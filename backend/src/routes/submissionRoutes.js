const express = require("express");
const router = express.Router();
const pool = require("../config/db");
const authMiddleware = require("../middleware/authMiddleware");
const { judgePythonSubmission } = require("../utils/judge");

// Submit & evaluate code (Student only)
router.post("/", authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== "student") {
      return res.status(403).json({ message: "Student access required" });
    }

    const { problem_id, code, language, auto_submitted } = req.body;

    if (!problem_id || !code || !language) {
      return res.status(400).json({ message: "Missing required fields" });
    }

    // 1️⃣ Fetch hidden testcases
    const tcResult = await pool.query(
      "SELECT input, expected_output FROM testcases WHERE problem_id = $1 AND is_hidden = true",
      [problem_id]
    );

    const hiddenTestcases = tcResult.rows;

    if (hiddenTestcases.length === 0) {
      return res
        .status(400)
        .json({ message: "No hidden testcases found" });
    }

    // 2️⃣ Run judge (Python only for now)
    let judgeResult;
    if (language === "python") {
      judgeResult = await judgePythonSubmission(code, hiddenTestcases);
    } else {
      return res.status(400).json({ message: "Language not supported yet" });
    }

    // 3️⃣ Store submission + score
    const submissionResult = await pool.query(
      `INSERT INTO submissions 
       (student_id, problem_id, code, language, score, auto_submitted)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [
        req.user.id,
        problem_id,
        code,
        language,
        judgeResult.score,
        auto_submitted || false,
      ]
    );

    // 4️⃣ Respond with evaluation
    res.status(201).json({
      message: "Submission evaluated successfully",
      submission: submissionResult.rows[0],
      evaluation: judgeResult,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Evaluation failed" });
  }
});

module.exports = router;