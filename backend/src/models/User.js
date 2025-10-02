const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const User = sequelize.define('User', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  telegram_id: {
    type: DataTypes.STRING,
    allowNull: true,
    unique: true,
  },
  name: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  email: {
    type: DataTypes.STRING,
    allowNull: false,
    unique: true,
  },
  password_hash: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  role: {
    type: DataTypes.ENUM('user','admin'),
    defaultValue: 'user',
  },
  registration_step: {
    // for Telegram conversational registration (0/1/2)
    type: DataTypes.INTEGER,
    allowNull: true,
  }
}, {
  tableName: 'users',
  underscored: true,
});

module.exports = User;
