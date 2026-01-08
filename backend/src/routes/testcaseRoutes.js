const express = require("express");
const router = express.Router();
const pool = require("../config/db");
const adminMiddleware = require("../middleware/adminMiddleware");

// Add testcase to a problem (Admin only)
router.post("/:problemId", adminMiddleware, async (req, res) => {
  try {
    const { input, expected_output, is_hidden } = req.body;
    const { problemId } = req.params;

    if (!input || !expected_output) {
      return res
        .status(400)
        .json({ message: "Input and expected output are required" });
    }

    const result = await pool.query(
      `INSERT INTO testcases (problem_id, input, expected_output, is_hidden)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [problemId, input, expected_output, is_hidden || false]
    );

    res.status(201).json({
      message: "Testcase added successfully",
      testcase: result.rows[0],
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

module.exports = router;