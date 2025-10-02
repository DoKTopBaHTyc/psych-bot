/**
 * Telegram Bot
 * Uses same database models to create tasks and send messages.
 */
require('dotenv').config();
const TelegramBot = require('node-telegram-bot-api');
const sequelize = require('../config/db');
const User = require('../models/User');
const Exercise = require('../models/Exercise');
const Task = require('../models/Task');
const cron = require('node-cron');

const TOKEN = process.env.TELEGRAM_BOT_TOKEN;
if (!TOKEN) {
  console.error('TELEGRAM_BOT_TOKEN not set. Bot will not start.');
  process.exit(1);
}

const bot = new TelegramBot(TOKEN, { polling: true });

// in-memory map for registration flow (simple)
const regState = {};

// helper utils
function isEmail(s) {
  return /\S+@\S+\.\S+/.test(s);
}

async function createAndSendTaskForUser(user, exerciseText) {
  const today = new Date().toISOString().slice(0,10);
  const t = await Task.create({ user_id: user.id, text: exerciseText, date_sent: today, status: 'pending' });
  try {
    await bot.sendMessage(user.telegram_id, `Ваше задание на сегодня:\n\n${exerciseText}\n\nID задания: ${t.id}\n\nКогда выполните — отправьте команду:\n/done ${t.id}`);
  } catch (err) {
    console.warn('Failed to send message to', user.telegram_id, err.message);
  }
}

// cron: every day at 09:00 Europe/Amsterdam
cron.schedule('0 9 * * *', async () => {
  console.log('Scheduler: creating and sending daily tasks');
  try {
    const users = await User.findAll({ where: { telegram_id: { [sequelize.Sequelize.Op.ne]: null } }});
    const exercises = await Exercise.findAll();
    if (exercises.length === 0) {
      console.warn('No exercises in pool. Skip sending.');
      return;
    }
    for (const u of users) {
      const ex = exercises[Math.floor(Math.random()*exercises.length)];
      await createAndSendTaskForUser(u, ex.text);
    }
  } catch (err) {
    console.error('Scheduler error', err);
  }
}, {
  timezone: 'Europe/Amsterdam'
});

bot.onText(/\/start/, async (msg) => {
  const chatId = msg.chat.id;
  let user = await User.findOne({ where: { telegram_id: String(chatId) }});
  if (user) {
    bot.sendMessage(chatId, `Привет, ${user.name}! Ты уже зарегистрирован. Используй /help для списка команд.`);
    return;
  }
  // create placeholder user with registration step 1 (awaiting name)
  user = await User.create({ telegram_id: String(chatId), name: 'unknown', email: '', registration_step: 1 });
  regState[chatId] = { step: 1, userId: user.id };
  bot.sendMessage(chatId, 'Привет! Для регистрации назови, пожалуйста, своё имя.');
});

bot.on('message', async (msg) => {
  const chatId = msg.chat.id;
  const text = (msg.text || '').trim();

  // ignore commands — they are handled elsewhere
  if (text.startsWith('/')) {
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
    bot.sendMessage(chatId, `Приятно познакомиться, ${text}! Теперь укажи, пожалуйста, свой e-mail.`);
    return;
  } else if (s.step === 2) {
    if (!isEmail(text)) {
      bot.sendMessage(chatId, 'Похоже, это не e-mail. Попробуй ещё раз.');
      return;
    }
    // finalize registration
    user.email = text;
    user.registration_step = null;
    await user.save();
    delete regState[chatId];
    bot.sendMessage(chatId, `Спасибо! Регистрация завершена. Каждый день в 09:00 ты будешь получать задание. Используй /help для команд.`);
    return;
  }
});

bot.onText(/\/help/, (msg) => {
  const chatId = msg.chat.id;
  const help = `
Команды бота:
/start — регистрация
/done <task_id> — отметить задание выполненным
/progress — показать статистику
/help — показать это сообщение
  `;
  bot.sendMessage(chatId, help);
});

bot.onText(/\/done (.+)/, async (msg, match) => {
  const chatId = msg.chat.id;
  const id = match[1].trim();
  try {
    const task = await Task.findOne({ where: { id, }, include: [{ model: User, as: 'User' }] });
    if (!task) {
      bot.sendMessage(chatId, 'Задание не найдено.');
      return;
    }
    const owner = await User.findByPk(task.user_id);
    if (!owner || String(owner.telegram_id) !== String(chatId)) {
      bot.sendMessage(chatId, 'Это не ваше задание или вы не зарегистрированы.');
      return;
    }
    task.status = 'completed';
    await task.save();
    bot.sendMessage(chatId, 'Отлично! Задание отмечено как выполненное. :)');
  } catch (err) {
    bot.sendMessage(chatId, 'Ошибка при отметке задания: ' + err.message);
  }
});

bot.onText(/\/progress/, async (msg) => {
  const chatId = msg.chat.id;
  const user = await User.findOne({ where: { telegram_id: String(chatId) }});
  if (!user) {
    bot.sendMessage(chatId, 'Вы не зарегистрированы. Используйте /start.');
    return;
  }
  const today = new Date();
  const todayStr = today.toISOString().slice(0,10);
  const weekStart = new Date(); weekStart.setDate(today.getDate()-6);
  const weekStartStr = weekStart.toISOString().slice(0,10);
  const monthStart = new Date(); monthStart.setDate(today.getDate()-29);
  const monthStartStr = monthStart.toISOString().slice(0,10);

  const total = await Task.count({ where: { user_id: user.id }});
  const completedToday = await Task.count({ where: { user_id: user.id, status: 'completed', date_sent: todayStr }});
  const completedWeek = await Task.count({ where: { user_id: user.id, status: 'completed', date_sent: { [sequelize.Sequelize.Op.between]: [weekStartStr, todayStr] } }});
  const completedMonth = await Task.count({ where: { user_id: user.id, status: 'completed', date_sent: { [sequelize.Sequelize.Op.between]: [monthStartStr, todayStr] } }});

  bot.sendMessage(chatId, `Статистика:
Всего заданий: ${total}
Выполнено сегодня: ${completedToday}
Выполнено за 7 дней: ${completedWeek}
Выполнено за 30 дней: ${completedMonth}`);
});

// sync DB on bot start (safe for dev)
async function start() {
  try {
    await sequelize.authenticate();
    await sequelize.sync(); // sync models (MVP)
    console.log('Bot connected to DB and models synced.');
    console.log('Bot started, polling Telegram.');
  } catch (err) {
    console.error('Bot DB connection error', err);
    process.exit(1);
  }
}
start();

module.exports = bot;
