require("dotenv").config();
const express = require("express");
const cookieParser = require("cookie-parser");
const cors = require("cors");
const sequelize = require("./config/db");
const User = require("./models/User");
const Exercise = require("./models/Exercise");
const authRoutes = require("./routes/auth");
const usersRoutes = require("./routes/users");
const tasksRoutes = require("./routes/tasks");
const exercisesRoutes = require("./routes/exercises");
const fs = require("fs");
const path = require("path");

const app = express();
app.use(express.json());
app.use(cookieParser());
app.use(
  cors({
    origin: process.env.FRONTEND_URL || "http://localhost:3000",
    credentials: true,
  })
);

app.use("/api/auth", authRoutes);
app.use("/api/users", usersRoutes);
app.use("/api/tasks", tasksRoutes);
app.use("/api/exercises", exercisesRoutes);

// health
app.get("/health", (req, res) => res.json({ ok: true }));

const PORT = process.env.BACKEND_PORT || 4000;

async function init() {
  try {
    await sequelize.authenticate();
    await sequelize.sync();
    console.log("Database connected and models synced.");

    // create admin if env present and not exists
    const adminEmail = process.env.ADMIN_EMAIL;
    const adminPassword = process.env.ADMIN_PASSWORD;
    if (adminEmail && adminPassword) {
      const existing = await User.findOne({ where: { email: adminEmail } });
      if (!existing) {
        // create admin with hashed password
        const bcrypt = require("bcrypt");
        const password_hash = await bcrypt.hash(adminPassword, 10);
        await User.create({
          name: "Admin",
          email: adminEmail,
          password_hash,
          role: "admin",
        });
        console.log("Admin user created:", adminEmail);
      }
    }

    // seed exercises if empty
    const count = await Exercise.count();
    if (count === 0) {
      const seedPath = path.join(__dirname, "data", "exercises.seed.json");
      if (fs.existsSync(seedPath)) {
        const arr = JSON.parse(fs.readFileSync(seedPath, "utf8"));
        for (const a of arr) {
          await Exercise.create({ text: a.text });
        }
        console.log("Seeded exercises pool.");
      }
    }

    app.listen(PORT, () => {
      console.log(`Backend listening on ${PORT}`);
    });
  } catch (err) {
    console.error("Initialization error", err);
    process.exit(1);
  }
}
init();
