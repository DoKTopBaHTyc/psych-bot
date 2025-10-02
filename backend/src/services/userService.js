const bcrypt = require('bcrypt');
const User = require('../models/User');

async function createUser({ name, email, password, role = 'user', telegram_id = null }) {
  const password_hash = password ? await bcrypt.hash(password, 10) : null;
  const user = await User.create({ name, email, password_hash, role, telegram_id });
  return user;
}

async function findByEmail(email) {
  return User.findOne({ where: { email } });
}

async function verifyPassword(user, password) {
  if (!user.password_hash) return false;
  return bcrypt.compare(password, user.password_hash);
}

module.exports = { createUser, findByEmail, verifyPassword };
