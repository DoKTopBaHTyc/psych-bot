const { Sequelize } = require("sequelize");
require("dotenv").config();

const DATABASE_URL =
  process.env.DATABASE_URL ||
  "postgres://postgres:postgres@postgres:5432/psychbot";

const sequelize = new Sequelize(DATABASE_URL, {
  dialect: "postgres",
  logging: false,
});

module.exports = sequelize;
