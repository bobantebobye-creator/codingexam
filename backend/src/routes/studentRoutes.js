const express = require("express");
const router = express.Router();
const pool = require("../config/db");
const { hashPassword } = require("../config/password");
const { comparePassword } = require("../config/password");
const { generateToken } = require("../config/jwt");
const authMiddleware = require("../middleware/authMiddleware");
// Student Registration
router.post("/register", async (req, res) => {
  try {
    const { college_id, name, password } = req.body;

    if (!college_id || !name || !password) {
      return res.status(400).json({ message: "All fields are required" });
    }

    // check if student already exists
    const existing = await pool.query(
      "SELECT * FROM students WHERE college_id = $1",
      [college_id]
    );

    if (existing.rows.length > 0) {
      return res.status(409).json({ message: "Student already exists" });
    }

    const password_hash = await hashPassword(password);

    await pool.query(
      "INSERT INTO students (college_id, name, password_hash) VALUES ($1, $2, $3)",
      [college_id, name, password_hash]
    );

    res.status(201).json({ message: "Student registered successfully" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});
// Student Login
router.post("/login", async (req, res) => {
  try {
    const { college_id, password } = req.body;

    if (!college_id || !password) {
      return res.status(400).json({ message: "All fields are required" });
    }

    const result = await pool.query(
      "SELECT * FROM students WHERE college_id = $1",
      [college_id]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    const student = result.rows[0];

    const isMatch = await comparePassword(password, student.password_hash);

    if (!isMatch) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    const token = generateToken({
      id: student.id,
      role: "student",
    });

    res.json({
      message: "Login successful",
      token,
      student: {
        id: student.id,
        college_id: student.college_id,
        name: student.name,
      },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});
// Protected route (test)
router.get("/profile", authMiddleware, async (req, res) => {
  res.json({
    message: "Protected route accessed",
    user: req.user,
  });
});

module.exports = router;