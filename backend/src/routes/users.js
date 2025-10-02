const express = require('express');
const router = express.Router();
const User = require('../models/User');
const auth = require('../middlewares/auth');
const role = require('../middlewares/role');
const { createUser } = require('../services/userService');
const { sign } = require('../utils/jwt');

router.post('/register', async (req, res) => {
  // duplicatе safe endpoint for web; already in auth - optional
  return res.status(400).json({ error: 'Use /auth/register' });
});

router.get('/me', auth, async (req, res) => {
  const u = req.user;
  return res.json({ id: u.id, name: u.name, email: u.email, role: u.role, telegram_id: u.telegram_id });
});

router.get('/', auth, role('admin'), async (req, res) => {
  const users = await User.findAll({ attributes: ['id','name','email','role','telegram_id'] });
  res.json(users);
});

// create admin user if ADMIN_EMAIL/ADMIN_PASSWORD set (used at startup)
module.exports = router;
