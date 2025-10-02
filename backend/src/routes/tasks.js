const express = require('express');
const router = express.Router();
const auth = require('../middlewares/auth');
const { getTodayTaskForUser, completeTask, progressStats } = require('../services/taskService');
const Task = require('../models/Task');

router.get('/today', auth, async (req, res) => {
  const task = await getTodayTaskForUser(req.user.id);
  if (!task) return res.json({ today: null });
  return res.json({ today: task });
});

router.post('/complete/:taskId', auth, async (req, res) => {
  try {
    const task = await completeTask(req.params.taskId, req.user.id);
    return res.json({ ok: true, task });
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
});

router.get('/progress', auth, async (req, res) => {
  const stats = await progressStats(req.user.id);
  res.json(stats);
});

router.get('/history', auth, async (req, res) => {
  const tasks = await Task.findAll({ where: { user_id: req.user.id }, order: [['date_sent','DESC']]});
  res.json(tasks);
});

module.exports = router;
