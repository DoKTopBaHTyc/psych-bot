/**
 * Telegram Bot
 * Uses same database models to create tasks and send messages.
 */
require("dotenv").config();
const TelegramBot = require("node-telegram-bot-api");
const sequelize = require("../config/db");
const User = require("../models/User");
const Exercise = require("../models/Exercise");
const Task = require("../models/Task");
const cron = require("node-cron");

// Функция для проверки email
function isEmail(email) {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

const TOKEN = process.env.TELEGRAM_BOT_TOKEN;
if (!TOKEN) {
  console.error("TELEGRAM_BOT_TOKEN not set. Bot will not start.");
  process.exit(1);
}

const bot = new TelegramBot(TOKEN, { polling: true });

// in-memory map for registration flow (simple)
const regState = {};

// Функция для создания главного меню
function getMainMenuKeyboard(isAdmin = false) {
  const keyboard = [
    [
      { text: "📋 Сегодняшнее задание", callback_data: "today_task" },
      { text: "🎯 Новое задание", callback_data: "get_task" },
    ],
    [
      { text: "📊 Мой прогресс", callback_data: "progress" },
      { text: "❓ Помощь", callback_data: "help" },
    ],
  ];

  if (isAdmin) {
    keyboard.push([
      { text: "👑 Разослать всем", callback_data: "admin_sendall" },
    ]);
  }

  return { inline_keyboard: keyboard };
}

// Функция для отправки главного меню
async function sendMainMenu(chatId, user) {
  const isAdmin = user && user.role === "admin";
  const message = `🏠 *Главное меню*\n\nПривет, ${
    user ? user.name : "друг"
  }! Выбери действие:`;

  await bot.sendMessage(chatId, message, {
    parse_mode: "Markdown",
    reply_markup: getMainMenuKeyboard(isAdmin),
  });
}

// helper utils
function isEmail(s) {
  return /\S+@\S+\.\S+/.test(s);
}

async function createAndSendTaskForUser(user, exerciseText) {
  const today = new Date().toISOString().slice(0, 10);
  const t = await Task.create({
    user_id: user.id,
    text: exerciseText,
    date_sent: today,
    status: "pending",
  });
  // Отправляем в Telegram только если у пользователя есть telegram_id
  if (user.telegram_id) {
    try {
      const message = `🎯 *Ваше задание на сегодня*\n\n📝 ${exerciseText}`;

      const keyboard = {
        inline_keyboard: [
          [
            { text: "✅ Выполнено", callback_data: `complete_${t.id}` },
            { text: "📊 Прогресс", callback_data: "progress" },
          ],
          [{ text: "📋 Главное меню", callback_data: "main_menu" }],
        ],
      };

      await bot.sendMessage(user.telegram_id, message, {
        parse_mode: "Markdown",
        reply_markup: keyboard,
      });
    } catch (err) {
      console.warn("Failed to send message to", user.telegram_id, err.message);
    }
  }

  return t; // Возвращаем созданное задание
}

// cron: every day at 09:00 Europe/Amsterdam
cron.schedule(
  "0 9 * * *",
  async () => {
    console.log("Scheduler: creating and sending daily tasks");
    try {
      // Получаем ВСЕХ пользователей (и Telegram, и веб)
      const allUsers = await User.findAll();
      const exercises = await Exercise.findAll();

      if (exercises.length === 0) {
        console.warn("No exercises in pool. Skip sending.");
        return;
      }

      const today = new Date().toISOString().slice(0, 10);

      for (const user of allUsers) {
        try {
          const randomExercise =
            exercises[Math.floor(Math.random() * exercises.length)];

          // Создаем задание в базе для ВСЕХ пользователей
          const task = await Task.create({
            user_id: user.id,
            text: randomExercise.text,
            date_sent: today,
            status: "pending",
          });

          // Отправляем в Telegram только если у пользователя есть telegram_id
          if (user.telegram_id) {
            try {
              const message = `🎯 *Ваше задание на сегодня*\n\n📝 ${randomExercise.text}`;

              const keyboard = {
                inline_keyboard: [
                  [
                    {
                      text: "✅ Выполнено",
                      callback_data: `complete_${task.id}`,
                    },
                    { text: "📊 Прогресс", callback_data: "progress" },
                  ],
                  [{ text: "📋 Главное меню", callback_data: "main_menu" }],
                ],
              };

              await bot.sendMessage(user.telegram_id, message, {
                parse_mode: "Markdown",
                reply_markup: keyboard,
              });

              console.log(
                `Task sent to Telegram user: ${user.name} (${user.telegram_id})`
              );
            } catch (telegramErr) {
              console.warn(
                `Failed to send Telegram message to ${user.name}:`,
                telegramErr.message
              );
            }
          } else {
            console.log(
              `Task created for web user: ${user.name} (${user.email})`
            );
          }
        } catch (userErr) {
          console.error(`Failed to create task for user ${user.id}:`, userErr);
        }
      }

      console.log(`Daily tasks created for ${allUsers.length} users`);
    } catch (err) {
      console.error("Scheduler error", err);
    }
  },
  {
    timezone: "Europe/Amsterdam",
  }
);

bot.onText(/\/start/, async (msg) => {
  const chatId = msg.chat.id;
  let user = await User.findOne({ where: { telegram_id: String(chatId) } });
  if (user) {
    await sendMainMenu(chatId, user);
    return;
  }
  // create placeholder user with registration step 1 (awaiting name)
  user = await User.create({
    telegram_id: String(chatId),
    name: "unknown",
    email: "",
    registration_step: 1,
  });
  regState[chatId] = { step: 1, userId: user.id };
  bot.sendMessage(
    chatId,
    "👋 *Добро пожаловать в Психологический бот!*\n\nДля начала работы мне нужно узнать тебя получше.\n\n📝 Как тебя зовут?",
    { parse_mode: "Markdown" }
  );
});

bot.on("message", async (msg) => {
  const chatId = msg.chat.id;
  const text = (msg.text || "").trim();

  // ignore commands — they are handled elsewhere
  if (text.startsWith("/")) {
    // handle /help, /done, /progress commands in onText listeners
    return;
  }

  const s = regState[chatId];
  if (!s) return;

  const user = await User.findByPk(s.userId);
  if (!user) return;

  if (s.step === 1) {
    // got name
    user.name = text;
    user.registration_step = 2;
    await user.save();
    regState[chatId].step = 2;
    bot.sendMessage(
      chatId,
      `✨ Приятно познакомиться, *${text}*!\n\n📧 Теперь укажи, пожалуйста, свой e-mail.`,
      { parse_mode: "Markdown" }
    );
    return;
  } else if (s.step === 2) {
    if (!isEmail(text)) {
      bot.sendMessage(
        chatId,
        "❌ Похоже, это не e-mail. Попробуй ещё раз.\n\n📧 Введи корректный e-mail адрес:"
      );
      return;
    }
    // finalize registration
    user.email = text;
    user.registration_step = null;
    await user.save();
    delete regState[chatId];

    const welcomeMessage = `🎉 *Отлично! Регистрация завершена.*\n\n🤖 Я буду присылать тебе психологические упражнения каждый день в 09:00.\n\n💡 А пока можешь получить первое задание прямо сейчас!`;

    await bot.sendMessage(chatId, welcomeMessage, { parse_mode: "Markdown" });
    await sendMainMenu(chatId, user);
    return;
  }
});

// Обработчик inline кнопок
bot.on("callback_query", async (callbackQuery) => {
  const msg = callbackQuery.message;
  const chatId = msg.chat.id;
  const data = callbackQuery.data;
  const user = await User.findOne({ where: { telegram_id: String(chatId) } });

  if (!user) {
    await bot.answerCallbackQuery(callbackQuery.id, {
      text: "Вы не зарегистрированы. Используйте /start",
    });
    return;
  }

  try {
    // Отвечаем на callback query чтобы убрать "загрузку"
    await bot.answerCallbackQuery(callbackQuery.id);

    if (data === "main_menu") {
      await sendMainMenu(chatId, user);
    } else if (data === "today_task") {
      await handleTodayTask(chatId, user);
    } else if (data === "get_task") {
      await handleGetTask(chatId, user);
    } else if (data === "progress") {
      await handleProgress(chatId, user);
    } else if (data === "help") {
      await handleHelp(chatId, user);
    } else if (data.startsWith("complete_")) {
      const taskId = data.replace("complete_", "");
      await handleCompleteTask(chatId, user, taskId);
    } else if (data === "admin_sendall" && user.role === "admin") {
      await handleAdminSendAll(chatId, user);
    } else if (data === "confirm_sendall" && user.role === "admin") {
      await handleConfirmSendAll(chatId, user);
    }
  } catch (err) {
    console.error("Error handling callback query:", err);
    await bot.answerCallbackQuery(callbackQuery.id, {
      text: "Произошла ошибка",
    });
  }
});

// Функции-обработчики для разных действий
async function handleTodayTask(chatId, user) {
  const today = new Date().toISOString().slice(0, 10);
  const todayTask = await Task.findOne({
    where: {
      user_id: user.id,
      date_sent: today,
    },
    order: [["createdAt", "DESC"]],
  });

  if (!todayTask) {
    const message = `📅 *Сегодняшнее задание*\n\n❌ У вас пока нет задания на сегодня.\n\n💡 Хотите получить задание прямо сейчас?`;

    const keyboard = {
      inline_keyboard: [
        [{ text: "🎯 Получить задание", callback_data: "get_task" }],
        [{ text: "📋 Главное меню", callback_data: "main_menu" }],
      ],
    };

    await bot.sendMessage(chatId, message, {
      parse_mode: "Markdown",
      reply_markup: keyboard,
    });
    return;
  }

  const statusEmoji = todayTask.status === "completed" ? "✅" : "⏳";
  const statusText =
    todayTask.status === "completed" ? "Выполнено" : "Ожидает выполнения";

  const message = `📅 *Ваше задание на сегодня*\n\n📝 ${todayTask.text}\n\n${statusEmoji} Статус: *${statusText}*`;

  const keyboard = {
    inline_keyboard: [],
  };

  if (todayTask.status === "pending") {
    keyboard.inline_keyboard.push([
      {
        text: "✅ Отметить выполненным",
        callback_data: `complete_${todayTask.id}`,
      },
    ]);
  }

  keyboard.inline_keyboard.push([
    { text: "📊 Мой прогресс", callback_data: "progress" },
    { text: "📋 Главное меню", callback_data: "main_menu" },
  ]);

  await bot.sendMessage(chatId, message, {
    parse_mode: "Markdown",
    reply_markup: keyboard,
  });
}

async function handleGetTask(chatId, user) {
  try {
    const exercises = await Exercise.findAll();
    if (exercises.length === 0) {
      await bot.sendMessage(
        chatId,
        "❌ В базе нет упражнений. Обратитесь к администратору."
      );
      return;
    }

    const randomExercise =
      exercises[Math.floor(Math.random() * exercises.length)];
    await createAndSendTaskForUser(user, randomExercise.text);
  } catch (err) {
    console.error("Error in handleGetTask:", err);
    await bot.sendMessage(chatId, "❌ Произошла ошибка при создании задания.");
  }
}

async function handleProgress(chatId, user) {
  const today = new Date();
  const todayStr = today.toISOString().slice(0, 10);
  const weekStart = new Date();
  weekStart.setDate(today.getDate() - 6);
  const weekStartStr = weekStart.toISOString().slice(0, 10);
  const monthStart = new Date();
  monthStart.setDate(today.getDate() - 29);
  const monthStartStr = monthStart.toISOString().slice(0, 10);

  const total = await Task.count({ where: { user_id: user.id } });
  const completedToday = await Task.count({
    where: { user_id: user.id, status: "completed", date_sent: todayStr },
  });
  const completedWeek = await Task.count({
    where: {
      user_id: user.id,
      status: "completed",
      date_sent: { [sequelize.Sequelize.Op.between]: [weekStartStr, todayStr] },
    },
  });
  const completedMonth = await Task.count({
    where: {
      user_id: user.id,
      status: "completed",
      date_sent: {
        [sequelize.Sequelize.Op.between]: [monthStartStr, todayStr],
      },
    },
  });

  const message = `📊 *Ваша статистика*\n\n📈 Всего заданий: *${total}*\n✅ Выполнено сегодня: *${completedToday}*\n📅 За 7 дней: *${completedWeek}*\n📆 За 30 дней: *${completedMonth}*`;

  const keyboard = {
    inline_keyboard: [
      [
        { text: "📋 Сегодняшнее задание", callback_data: "today_task" },
        { text: "🎯 Новое задание", callback_data: "get_task" },
      ],
      [{ text: "📋 Главное меню", callback_data: "main_menu" }],
    ],
  };

  await bot.sendMessage(chatId, message, {
    parse_mode: "Markdown",
    reply_markup: keyboard,
  });
}

async function handleHelp(chatId, user) {
  let message = `❓ *Помощь*\n\n🤖 Я помогу тебе развиваться с помощью психологических упражнений!\n\n*Что я умею:*\n• 📋 Показать сегодняшнее задание\n• 🎯 Дать новое задание\n• 📊 Показать твой прогресс\n• ✅ Отметить задания выполненными\n\n⏰ Каждый день в 09:00 я присылаю новое задание автоматически.`;

  if (user.role === "admin") {
    message += `\n\n👑 *Админские функции:*\n• Рассылка заданий всем пользователям\n• Команда: /admin <код> для получения прав`;
  }

  message += `\n\n🔗 *Дополнительно:*\n• /link <email> — связать с веб-аккаунтом`;

  const keyboard = {
    inline_keyboard: [
      [{ text: "📋 Главное меню", callback_data: "main_menu" }],
    ],
  };

  await bot.sendMessage(chatId, message, {
    parse_mode: "Markdown",
    reply_markup: keyboard,
  });
}

async function handleCompleteTask(chatId, user, taskId) {
  try {
    const task = await Task.findOne({
      where: { id: taskId },
    });

    if (!task) {
      await bot.sendMessage(chatId, "❌ Задание не найдено.");
      return;
    }

    const owner = await User.findByPk(task.user_id);
    if (!owner || String(owner.telegram_id) !== String(chatId)) {
      await bot.sendMessage(
        chatId,
        "❌ Это не ваше задание или вы не зарегистрированы."
      );
      return;
    }

    if (task.status === "completed") {
      await bot.sendMessage(chatId, "✅ Это задание уже выполнено!");
      return;
    }

    task.status = "completed";
    await task.save();

    const message = `🎉 *Отлично! Задание выполнено!*\n\n✨ Вы сделали еще один шаг к личностному росту.\n\n📊 Хотите посмотреть свой прогресс?`;

    const keyboard = {
      inline_keyboard: [
        [
          { text: "📊 Мой прогресс", callback_data: "progress" },
          { text: "🎯 Новое задание", callback_data: "get_task" },
        ],
        [{ text: "📋 Главное меню", callback_data: "main_menu" }],
      ],
    };

    await bot.sendMessage(chatId, message, {
      parse_mode: "Markdown",
      reply_markup: keyboard,
    });
  } catch (err) {
    console.error("Error completing task:", err);
    await bot.sendMessage(
      chatId,
      "❌ Ошибка при отметке задания: " + err.message
    );
  }
}

async function handleAdminSendAll(chatId, user) {
  const message = `👑 *Админская панель*\n\n📤 Вы действительно хотите разослать задания всем пользователям?`;

  const keyboard = {
    inline_keyboard: [
      [
        { text: "✅ Да, разослать", callback_data: "confirm_sendall" },
        { text: "❌ Отмена", callback_data: "main_menu" },
      ],
    ],
  };

  await bot.sendMessage(chatId, message, {
    parse_mode: "Markdown",
    reply_markup: keyboard,
  });
}

async function handleConfirmSendAll(chatId, user) {
  try {
    await bot.sendMessage(chatId, "📤 *Начинаю рассылку заданий...*", {
      parse_mode: "Markdown",
    });

    // Получаем ВСЕХ пользователей (и Telegram, и веб)
    const users = await User.findAll();

    const exercises = await Exercise.findAll();
    if (exercises.length === 0) {
      await bot.sendMessage(chatId, "❌ В базе нет упражнений для рассылки.");
      return;
    }

    let sent = 0;
    let errors = 0;

    for (const u of users) {
      try {
        const ex = exercises[Math.floor(Math.random() * exercises.length)];
        await createAndSendTaskForUser(u, ex.text);
        sent++;
      } catch (err) {
        console.error(`Failed to send task to user ${u.id}:`, err);
        errors++;
      }
    }

    const resultMessage = `✅ *Рассылка завершена!*\n\n📊 Статистика:\n• Отправлено: *${sent}*\n• Ошибок: *${errors}*\n• Всего пользователей: *${users.length}*`;

    const keyboard = {
      inline_keyboard: [
        [{ text: "📋 Главное меню", callback_data: "main_menu" }],
      ],
    };

    await bot.sendMessage(chatId, resultMessage, {
      parse_mode: "Markdown",
      reply_markup: keyboard,
    });
  } catch (err) {
    console.error("Error in handleConfirmSendAll:", err);
    await bot.sendMessage(chatId, "❌ Произошла ошибка при рассылке заданий.");
  }
}

bot.onText(/\/help/, async (msg) => {
  const chatId = msg.chat.id;
  const user = await User.findOne({ where: { telegram_id: String(chatId) } });

  if (!user) {
    bot.sendMessage(
      chatId,
      "Вы не зарегистрированы. Используйте /start для начала работы."
    );
    return;
  }

  await handleHelp(chatId, user);
});

bot.onText(/\/done (.+)/, async (msg, match) => {
  const chatId = msg.chat.id;
  const id = match[1].trim();
  try {
    const task = await Task.findOne({
      where: { id },
      include: [{ model: User, as: "User" }],
    });
    if (!task) {
      bot.sendMessage(chatId, "Задание не найдено.");
      return;
    }
    const owner = await User.findByPk(task.user_id);
    if (!owner || String(owner.telegram_id) !== String(chatId)) {
      bot.sendMessage(
        chatId,
        "Это не ваше задание или вы не зарегистрированы."
      );
      return;
    }
    task.status = "completed";
    await task.save();
    bot.sendMessage(chatId, "Отлично! Задание отмечено как выполненное. :)");
  } catch (err) {
    bot.sendMessage(chatId, "Ошибка при отметке задания: " + err.message);
  }
});

// Команда для получения задания прямо сейчас (для тестирования)
bot.onText(/\/gettask/, async (msg) => {
  const chatId = msg.chat.id;
  const user = await User.findOne({ where: { telegram_id: String(chatId) } });
  if (!user) {
    bot.sendMessage(chatId, "Вы не зарегистрированы. Используйте /start.");
    return;
  }

  await handleGetTask(chatId, user);
});

// Команда для просмотра сегодняшнего задания
bot.onText(/\/today/, async (msg) => {
  const chatId = msg.chat.id;
  const user = await User.findOne({ where: { telegram_id: String(chatId) } });
  if (!user) {
    bot.sendMessage(chatId, "Вы не зарегистрированы. Используйте /start.");
    return;
  }

  await handleTodayTask(chatId, user);
});

bot.onText(/\/progress/, async (msg) => {
  const chatId = msg.chat.id;
  const user = await User.findOne({ where: { telegram_id: String(chatId) } });
  if (!user) {
    bot.sendMessage(chatId, "Вы не зарегистрированы. Используйте /start.");
    return;
  }

  await handleProgress(chatId, user);
});

// Команда для связывания Telegram аккаунта с веб-аккаунтом
bot.onText(/\/link (.+)/, async (msg, match) => {
  const chatId = msg.chat.id;
  const email = match[1].trim();

  if (!isEmail(email)) {
    bot.sendMessage(
      chatId,
      "❌ Неверный формат email. Попробуйте еще раз.\n\nПример: /link user@example.com"
    );
    return;
  }

  try {
    const telegramUser = await User.findOne({
      where: { telegram_id: String(chatId) },
    });
    if (!telegramUser) {
      bot.sendMessage(
        chatId,
        "❌ Вы не зарегистрированы в Telegram боте. Используйте /start."
      );
      return;
    }

    const webUser = await User.findOne({ where: { email: email } });
    if (!webUser) {
      bot.sendMessage(
        chatId,
        `❌ Пользователь с email ${email} не найден в системе.\n\nСначала зарегистрируйтесь на сайте: http://localhost:3000/register`
      );
      return;
    }

    if (webUser.telegram_id) {
      bot.sendMessage(
        chatId,
        `❌ Этот email уже связан с другим Telegram аккаунтом.`
      );
      return;
    }

    // Связываем аккаунты: переносим данные из веб-аккаунта в Telegram аккаунт
    telegramUser.email = webUser.email;
    telegramUser.role = webUser.role; // Сохраняем роль из веб-аккаунта
    if (webUser.password_hash) {
      telegramUser.password_hash = webUser.password_hash; // Сохраняем пароль для веб-входа
    }
    await telegramUser.save();

    // Переносим все задания с веб-аккаунта на Telegram аккаунт
    await Task.update(
      { user_id: telegramUser.id },
      { where: { user_id: webUser.id } }
    );

    // Удаляем старый веб-аккаунт
    await webUser.destroy();

    bot.sendMessage(
      chatId,
      `✅ *Аккаунты успешно связаны!*\n\nТеперь вы можете:\n• Получать задания в Telegram\n• Входить на сайт с тем же email\n• Видеть единую историю заданий\n\n🌐 Сайт: http://localhost:3000`,
      {
        parse_mode: "Markdown",
      }
    );
  } catch (err) {
    console.error("Error linking accounts:", err);
    bot.sendMessage(chatId, "❌ Произошла ошибка при связывании аккаунтов.");
  }
});

// Команда для получения админских прав (с секретным кодом)
bot.onText(/\/admin (.+)/, async (msg, match) => {
  const chatId = msg.chat.id;
  const code = match[1].trim();

  // Секретный код для получения админских прав
  const ADMIN_CODE = process.env.TELEGRAM_ADMIN_CODE || "admin123";

  if (code !== ADMIN_CODE) {
    bot.sendMessage(chatId, "Неверный код администратора.");
    return;
  }

  const user = await User.findOne({ where: { telegram_id: String(chatId) } });
  if (!user) {
    bot.sendMessage(chatId, "Вы не зарегистрированы. Используйте /start.");
    return;
  }

  if (user.role === "admin") {
    bot.sendMessage(chatId, "Вы уже являетесь администратором.");
    return;
  }

  // Делаем пользователя админом
  user.role = "admin";
  await user.save();

  bot.sendMessage(
    chatId,
    "🎉 Поздравляем! Вы получили права администратора.\n\nТеперь вам доступны команды:\n/sendall — рассылка заданий всем пользователям"
  );
});

// Админская команда для ручной рассылки заданий всем пользователям
bot.onText(/\/sendall/, async (msg) => {
  const chatId = msg.chat.id;
  const user = await User.findOne({ where: { telegram_id: String(chatId) } });

  if (!user) {
    bot.sendMessage(chatId, "Вы не зарегистрированы. Используйте /start.");
    return;
  }

  if (user.role !== "admin") {
    bot.sendMessage(
      chatId,
      "Эта команда доступна только администраторам.\n\nЧтобы получить права администратора, используйте:\n/admin <секретный_код>"
    );
    return;
  }

  try {
    bot.sendMessage(chatId, "Начинаю рассылку заданий всем пользователям...");

    // Получаем ВСЕХ пользователей (и Telegram, и веб)
    const users = await User.findAll();

    const exercises = await Exercise.findAll();
    if (exercises.length === 0) {
      bot.sendMessage(chatId, "В базе нет упражнений для рассылки.");
      return;
    }

    let sent = 0;
    let errors = 0;

    for (const u of users) {
      try {
        const ex = exercises[Math.floor(Math.random() * exercises.length)];
        await createAndSendTaskForUser(u, ex.text);
        sent++;
      } catch (err) {
        console.error(`Failed to send task to user ${u.id}:`, err);
        errors++;
      }
    }

    bot.sendMessage(
      chatId,
      `Рассылка завершена!\nОтправлено: ${sent}\nОшибок: ${errors}`
    );
  } catch (err) {
    console.error("Error in /sendall:", err);
    bot.sendMessage(chatId, "Произошла ошибка при рассылке заданий.");
  }
});

// sync DB on bot start (safe for dev)
async function start() {
  try {
    await sequelize.authenticate();
    await sequelize.sync(); // sync models (MVP)
    console.log("Bot connected to DB and models synced.");
    console.log("Bot started, polling Telegram.");
  } catch (err) {
    console.error("Bot DB connection error", err);
    process.exit(1);
  }
}
start();

module.exports = { bot, createAndSendTaskForUser };
