const express = require("express");
const router = express.Router();
const auth = require("../middlewares/auth");
const role = require("../middlewares/role");
const {
  getTodayTaskForUser,
  completeTask,
  progressStats,
} = require("../services/taskService");
const Task = require("../models/Task");
const User = require("../models/User");
const Exercise = require("../models/Exercise");

router.get("/today", auth, async (req, res) => {
  const task = await getTodayTaskForUser(req.user.id);
  if (!task) return res.json({ today: null });
  return res.json({ today: task });
});

router.post("/complete/:taskId", auth, async (req, res) => {
  try {
    const task = await completeTask(req.params.taskId, req.user.id);
    return res.json({ ok: true, task });
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
});

router.get("/progress", auth, async (req, res) => {
  const stats = await progressStats(req.user.id);
  res.json(stats);
});

router.get("/history", auth, async (req, res) => {
  const tasks = await Task.findAll({
    where: { user_id: req.user.id },
    order: [["date_sent", "DESC"]],
  });
  res.json(tasks);
});

// Создание нового задания для пользователя
router.post("/create", auth, async (req, res) => {
  try {
    const exercises = await Exercise.findAll();
    if (exercises.length === 0) {
      return res.status(400).json({ error: "Нет доступных упражнений" });
    }

    const today = new Date().toISOString().slice(0, 10);
    const randomExercise =
      exercises[Math.floor(Math.random() * exercises.length)];

    const task = await Task.create({
      user_id: req.user.id,
      text: randomExercise.text,
      date_sent: today,
      status: "pending",
    });

    res.json({
      message: "Задание создано",
      task: {
        id: task.id,
        text: task.text,
        date_sent: task.date_sent,
        status: task.status,
      },
    });
  } catch (err) {
    console.error("Error creating task:", err);
    res.status(500).json({ error: "Ошибка при создании задания" });
  }
});

// Рассылка заданий всем пользователям (только для админов)
router.post("/sendall", auth, role("admin"), async (req, res) => {
  try {
    // Получаем ВСЕХ пользователей (и Telegram, и веб)
    const users = await User.findAll();

    const exercises = await Exercise.findAll();
    if (exercises.length === 0) {
      return res.status(400).json({ error: "Нет упражнений для рассылки" });
    }

    const today = new Date().toISOString().slice(0, 10);
    let sent = 0;
    let errors = 0;

    // Импортируем функцию для красивой отправки заданий
    const { createAndSendTaskForUser } = require("../bot/bot");

    for (const user of users) {
      try {
        const randomExercise =
          exercises[Math.floor(Math.random() * exercises.length)];

        // Используем красивую функцию отправки задания
        await createAndSendTaskForUser(user, randomExercise.text);

        sent++;
      } catch (err) {
        console.error(`Failed to send task to user ${user.id}:`, err);
        errors++;
      }
    }

    res.json({
      message: "Рассылка завершена",
      sent,
      errors,
      totalUsers: users.length,
    });
  } catch (err) {
    console.error("Error in sendall:", err);
    res.status(500).json({ error: "Ошибка при рассылке заданий" });
  }
});

module.exports = router;
