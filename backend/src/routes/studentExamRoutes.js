const express = require("express");
const router = express.Router();
const pool = require("../config/db");
const authMiddleware = require("../middleware/authMiddleware");

// ================= SUBMIT EXAM =================
router.post("/exams/:examId/submit", authMiddleware, async (req, res) => {
  try {
    const { examId } = req.params;
    const { auto_submitted } = req.body;

    // 1️⃣ Check if exam already submitted
    const existing = await pool.query(
      `SELECT id FROM exam_results WHERE exam_id = $1 AND student_id = $2`,
      [examId, req.user.id]
    );

    if (existing.rows.length > 0) {
      return res.status(400).json({
        message: "Exam already submitted",
      });
    }

    // 2️⃣ Calculate FINAL score
    const scoreResult = await pool.query(
      `
      SELECT COALESCE(SUM(score), 0) AS total_score
      FROM submissions
      WHERE student_id = $1
        AND problem_id IN (
          SELECT id FROM problems WHERE exam_id = $2
        )
      `,
      [req.user.id, examId]
    );

    const totalScore = scoreResult.rows[0].total_score;

    // 3️⃣ Store final result
    await pool.query(
      `
      INSERT INTO exam_results (exam_id, student_id, total_score, auto_submitted)
      VALUES ($1, $2, $3, $4)
      `,
      [examId, req.user.id, totalScore, auto_submitted === true]
    );

    res.json({
      message: "Exam submitted successfully",
      total_score: totalScore,
      auto_submitted: auto_submitted === true,
    });
  } catch (err) {
    console.error("EXAM SUBMIT ERROR:", err);
    res.status(500).json({
      message: "Failed to submit exam",
    });
  }
});

module.exports = router;
