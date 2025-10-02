const express = require('express');
const router = express.Router();
const { createUser, findByEmail, verifyPassword } = require('../services/userService');
const { sign } = require('../utils/jwt');
const User = require('../models/User');

router.post('/register', async (req, res) => {
  try {
    const { name, email, password } = req.body;
    const exists = await findByEmail(email);
    if (exists) return res.status(400).json({ error: 'Email exists' });

    const user = await createUser({ name, email, password });
    return res.json({ id: user.id, email: user.email, name: user.name });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await findByEmail(email);
    if (!user) return res.status(400).json({ error: 'Invalid credentials' });

    const ok = await verifyPassword(user, password);
    if (!ok) return res.status(400).json({ error: 'Invalid credentials' });

    const token = sign(user);
    res.cookie('token', token, {
      httpOnly: true,
      maxAge: 7 * 24 * 3600 * 1000, // 7 days
    });

    return res.json({ message: 'ok', role: user.role });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

router.post('/logout', (req, res) => {
  res.clearCookie('token');
  res.json({ message: 'logged out' });
});

module.exports = router;
