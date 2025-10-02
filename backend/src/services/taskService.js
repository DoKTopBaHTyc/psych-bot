const Task = require('../models/Task');
const { Op } = require('sequelize');

async function createTaskForUser(userId, text, date_sent) {
  return Task.create({ user_id: userId, text, date_sent });
}

async function getTodayTaskForUser(userId) {
  const today = new Date().toISOString().slice(0,10);
  return Task.findOne({ where: { user_id: userId, date_sent: today } });
}

async function completeTask(taskId, userId) {
  const task = await Task.findOne({ where: { id: taskId, user_id: userId }});
  if (!task) throw new Error('Task not found');
  task.status = 'completed';
  await task.save();
  return task;
}

async function progressStats(userId) {
  const today = new Date();
  const todayStr = today.toISOString().slice(0,10);

  // week: last 7 days
  const weekStart = new Date();
  weekStart.setDate(today.getDate()-6);
  const weekStartStr = weekStart.toISOString().slice(0,10);

  // month: 30 days
  const monthStart = new Date();
  monthStart.setDate(today.getDate()-29);
  const monthStartStr = monthStart.toISOString().slice(0,10);

  const total = await Task.count({ where: { user_id: userId }});
  const completedToday = await Task.count({ where: { user_id: userId, status: 'completed', date_sent: todayStr }});
  const completedWeek = await Task.count({ where: { user_id: userId, status: 'completed', date_sent: { [Op.between]: [weekStartStr, todayStr] } }});
  const completedMonth = await Task.count({ where: { user_id: userId, status: 'completed', date_sent: { [Op.between]: [monthStartStr, todayStr] } }});

  return { total, completedToday, completedWeek, completedMonth };
}

module.exports = { createTaskForUser, getTodayTaskForUser, completeTask, progressStats };
