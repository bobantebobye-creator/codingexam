const express = require("express");
const router = express.Router();
const pool = require("../config/db");
const adminMiddleware = require("../middleware/adminMiddleware");

// Create Exam (Admin only)
router.post("/", adminMiddleware, async (req, res) => {
  try {
    const { title, start_time, end_time } = req.body;

    if (!title || !start_time || !end_time) {
      return res.status(400).json({ message: "All fields are required" });
    }

    const result = await pool.query(
      `INSERT INTO exams (title, start_time, end_time, created_by)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [title, start_time, end_time, req.user.id]
    );

    res.status(201).json({
      message: "Exam created successfully",
      exam: result.rows[0],
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

module.exports = router;