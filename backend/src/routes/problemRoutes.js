const express = require("express");
const router = express.Router();
const pool = require("../config/db");
const adminMiddleware = require("../middleware/adminMiddleware");

// Add problem to an exam (Admin only)
router.post("/:examId", adminMiddleware, async (req, res) => {
  try {
    const { title, description, constraints } = req.body;
    const { examId } = req.params;

    if (!title || !description) {
      return res.status(400).json({ message: "Title and description required" });
    }

    const result = await pool.query(
      `INSERT INTO problems (exam_id, title, description, constraints)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [examId, title, description, constraints || ""]
    );

    res.status(201).json({
      message: "Problem added successfully",
      problem: result.rows[0],
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

module.exports = router;