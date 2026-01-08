const express = require("express");
const router = express.Router();
const pool = require("../config/db");
const authMiddleware = require("../middleware/authMiddleware");

// ================= GET AVAILABLE EXAMS =================
router.get("/exams", authMiddleware, async (req, res) => {
  try {
    const studentId = req.user.id;

    // Get exams that are currently active (NOW BETWEEN start_time AND end_time)
    // Exclude exams that are locked for this student
    const result = await pool.query(
      `
      SELECT e.id, e.title, e.start_time, e.end_time
      FROM exams e
      WHERE NOW() BETWEEN e.start_time AND e.end_time
        AND NOT EXISTS (
          SELECT 1 FROM exam_attempts ea
          WHERE ea.exam_id = e.id
            AND ea.student_id = $1
            AND ea.is_locked = TRUE
        )
      ORDER BY e.start_time ASC
      `,
      [studentId]
    );

    res.json({
      exams: result.rows,
    });
  } catch (err) {
    console.error("GET EXAMS ERROR:", err);
    res.status(500).json({
      message: "Failed to fetch exams",
    });
  }
});

// ================= GET EXAM PROBLEMS =================
router.get("/exams/:examId/problems", authMiddleware, async (req, res) => {
  try {
    const { examId } = req.params;
    const studentId = req.user.id;

    // Check if exam exists and is active
    const examCheck = await pool.query(
      `SELECT id FROM exams WHERE id = $1 AND NOW() BETWEEN start_time AND end_time`,
      [examId]
    );

    if (examCheck.rows.length === 0) {
      return res.status(404).json({
        message: "Exam not found or not active",
      });
    }

    // Check if exam is locked for this student
    const lockCheck = await pool.query(
      `SELECT is_locked FROM exam_attempts WHERE exam_id = $1 AND student_id = $2`,
      [examId, studentId]
    );

    if (lockCheck.rows.length > 0 && lockCheck.rows[0].is_locked) {
      return res.status(403).json({
        message: "Exam is locked for you",
      });
    }

    // Get problems for this exam
    const result = await pool.query(
      `
      SELECT id, title, description, constraints
      FROM problems
      WHERE exam_id = $1
      ORDER BY id ASC
      `,
      [examId]
    );

    res.json({
      problems: result.rows,
    });
  } catch (err) {
    console.error("GET EXAM PROBLEMS ERROR:", err);
    res.status(500).json({
      message: "Failed to fetch problems",
    });
  }
});

// ================= GET PROBLEM DETAILS =================
router.get("/problems/:problemId", authMiddleware, async (req, res) => {
  try {
    const { problemId } = req.params;
    const studentId = req.user.id;

    // Get problem with exam info
    const problemResult = await pool.query(
      `
      SELECT p.id, p.title, p.description, p.constraints, p.exam_id,
             e.start_time, e.end_time
      FROM problems p
      JOIN exams e ON p.exam_id = e.id
      WHERE p.id = $1
      `,
      [problemId]
    );

    if (problemResult.rows.length === 0) {
      return res.status(404).json({
        message: "Problem not found",
      });
    }

    const problem = problemResult.rows[0];

    // Check if exam is active
    const now = new Date();
    const startTime = new Date(problem.start_time);
    const endTime = new Date(problem.end_time);

    if (now < startTime || now > endTime) {
      return res.status(403).json({
        message: "Exam is not active",
      });
    }

    // Check if exam is locked for this student
    const lockCheck = await pool.query(
      `SELECT is_locked FROM exam_attempts WHERE exam_id = $1 AND student_id = $2`,
      [problem.exam_id, studentId]
    );

    if (lockCheck.rows.length > 0 && lockCheck.rows[0].is_locked) {
      return res.status(403).json({
        message: "Exam is locked for you",
      });
    }

    // Get sample testcases (non-hidden only)
    const testcasesResult = await pool.query(
      `
      SELECT input, expected_output
      FROM testcases
      WHERE problem_id = $1 AND is_hidden = FALSE
      ORDER BY id ASC
      `,
      [problemId]
    );

    res.json({
      problem: {
        id: problem.id,
        title: problem.title,
        description: problem.description,
        constraints: problem.constraints,
        sampleTestcases: testcasesResult.rows,
      },
    });
  } catch (err) {
    console.error("GET PROBLEM DETAILS ERROR:", err);
    res.status(500).json({
      message: "Failed to fetch problem details",
    });
  }
});

// ================= RECORD VIOLATION =================
router.post("/exams/:examId/violations", authMiddleware, async (req, res) => {
  try {
    const { examId } = req.params;
    const { violation_type } = req.body;
    const studentId = req.user.id;

    // Validate violation type
    if (
      violation_type !== "FULLSCREEN_EXIT" &&
      violation_type !== "TAB_SWITCH"
    ) {
      return res.status(400).json({
        message: "Invalid violation type",
      });
    }

    // Check if exam is already locked
    const lockCheck = await pool.query(
      `SELECT is_locked FROM exam_attempts WHERE exam_id = $1 AND student_id = $2`,
      [examId, studentId]
    );

    if (lockCheck.rows.length > 0 && lockCheck.rows[0].is_locked) {
      return res.status(403).json({
        message: "Exam already submitted",
      });
    }

    // Check if exam is active
    const examCheck = await pool.query(
      `SELECT id FROM exams WHERE id = $1 AND NOW() BETWEEN start_time AND end_time`,
      [examId]
    );

    if (examCheck.rows.length === 0) {
      return res.status(403).json({
        message: "Exam not active",
      });
    }

    // Insert violation
    await pool.query(
      `
      INSERT INTO violations (exam_id, student_id, violation_type)
      VALUES ($1, $2, $3)
      `,
      [examId, studentId, violation_type]
    );

    // Count total violations for this student + exam
    const countResult = await pool.query(
      `
      SELECT COUNT(*) as violation_count
      FROM violations
      WHERE exam_id = $1 AND student_id = $2
      `,
      [examId, studentId]
    );

    const violationCount = parseInt(countResult.rows[0].violation_count);
    const shouldAutoSubmit = violationCount >= 2;

    res.json({
      violation_count: violationCount,
      should_auto_submit: shouldAutoSubmit,
    });
  } catch (err) {
    console.error("RECORD VIOLATION ERROR:", err);
    res.status(500).json({
      message: "Failed to record violation",
    });
  }
});

// ================= SUBMIT EXAM =================
router.post("/exams/:examId/submit", authMiddleware, async (req, res) => {
  try {
    const { examId } = req.params;
    const { auto_submitted } = req.body;

    // 0️⃣ Check if exam is locked for this student
    const lockCheck = await pool.query(
      `SELECT is_locked FROM exam_attempts WHERE exam_id = $1 AND student_id = $2`,
      [examId, req.user.id]
    );

    if (lockCheck.rows.length > 0 && lockCheck.rows[0].is_locked) {
      return res.status(403).json({
        message: "Exam already submitted",
      });
    }

    // 1️⃣ Check if exam exists and is active
    const examCheck = await pool.query(
      `SELECT id FROM exams WHERE id = $1 AND NOW() BETWEEN start_time AND end_time`,
      [examId]
    );

    if (examCheck.rows.length === 0) {
      return res.status(403).json({
        message: "Exam not found or not active",
      });
    }

    // 2️⃣ Calculate FINAL score (SUM of BEST scores per problem)
    const scoreResult = await pool.query(
      `
      SELECT COALESCE(SUM(max_score), 0) AS total_score
      FROM (
        SELECT problem_id, MAX(score) as max_score
        FROM submissions
        WHERE student_id = $1
          AND problem_id IN (
            SELECT id FROM problems WHERE exam_id = $2
          )
        GROUP BY problem_id
      ) as best_scores
      `,
      [req.user.id, examId]
    );

    const totalScore = scoreResult.rows[0].total_score;

    // 3️⃣ Store final result
    await pool.query(
      `
      INSERT INTO exam_results (exam_id, student_id, total_score, auto_submitted)
      VALUES ($1, $2, $3, $4)
      ON CONFLICT (exam_id, student_id) DO NOTHING
      `,
      [examId, req.user.id, totalScore, auto_submitted === true]
    );

    // 4️⃣ Lock the exam for this student
    await pool.query(
      `
      INSERT INTO exam_attempts (exam_id, student_id, is_locked, locked_at)
      VALUES ($1, $2, TRUE, NOW())
      ON CONFLICT (exam_id, student_id)
      DO UPDATE SET is_locked = TRUE, locked_at = NOW()
      `,
      [examId, req.user.id]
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
