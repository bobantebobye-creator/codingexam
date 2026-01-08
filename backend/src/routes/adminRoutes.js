const express = require("express");
const router = express.Router();
const pool = require("../config/db");
const { comparePassword } = require("../config/password");
const { generateToken } = require("../config/jwt");
const adminMiddleware = require("../middleware/adminMiddleware");
const multer = require("multer");
const path = require("path");
const fs = require("fs").promises;
const { parseDocument } = require("../utils/documentParser");

// Configure multer for file uploads
const uploadDir = path.join(__dirname, "../../temp/uploads");
const upload = multer({
  storage: multer.diskStorage({
    destination: async (req, file, cb) => {
      try {
        await fs.mkdir(uploadDir, { recursive: true });
        cb(null, uploadDir);
      } catch (error) {
        cb(error);
      }
    },
    filename: (req, file, cb) => {
      const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
      cb(null, uniqueSuffix + path.extname(file.originalname));
    },
  }),
  fileFilter: (req, file, cb) => {
    const allowedTypes = [".json", ".pdf", ".docx"];
    const ext = path.extname(file.originalname).toLowerCase();
    if (allowedTypes.includes(ext)) {
      cb(null, true);
    } else {
      cb(new Error("Only JSON, PDF, and DOCX files are allowed"));
    }
  },
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB
  },
});

// Admin Login
router.post("/login", async (req, res) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({ message: "All fields are required" });
    }

    const result = await pool.query(
      "SELECT * FROM admins WHERE username = $1",
      [username]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    const admin = result.rows[0];

    const isMatch = await comparePassword(password, admin.password_hash);

    if (!isMatch) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    const token = generateToken({
      id: admin.id,
      role: "admin",
    });

    res.json({
      message: "Admin login successful",
      token,
      admin: {
        id: admin.id,
        username: admin.username,
      },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

// ================= GET ALL EXAMS =================
router.get("/exams", adminMiddleware, async (req, res) => {
  try {
    const result = await pool.query(
      `
      SELECT e.id, e.title, e.start_time, e.end_time,
             COUNT(DISTINCT er.student_id) as total_submissions
      FROM exams e
      LEFT JOIN exam_results er ON e.id = er.exam_id
      GROUP BY e.id, e.title, e.start_time, e.end_time
      ORDER BY e.created_at DESC
      `
    );

    res.json({
      exams: result.rows,
    });
  } catch (err) {
    console.error("GET ADMIN EXAMS ERROR:", err);
    res.status(500).json({
      message: "Failed to fetch exams",
    });
  }
});

// ================= GET EXAM RESULTS =================
router.get("/exams/:examId/results", adminMiddleware, async (req, res) => {
  try {
    const { examId } = req.params;

    // Check if exam exists
    const examCheck = await pool.query(`SELECT id FROM exams WHERE id = $1`, [
      examId,
    ]);

    if (examCheck.rows.length === 0) {
      return res.status(404).json({
        message: "Exam not found",
      });
    }

    const result = await pool.query(
      `
      SELECT er.student_id, s.college_id, s.name as student_name,
             er.total_score, er.auto_submitted, er.submitted_at
      FROM exam_results er
      JOIN students s ON er.student_id = s.id
      WHERE er.exam_id = $1
      ORDER BY er.total_score DESC, er.submitted_at ASC
      `,
      [examId]
    );

    res.json({
      results: result.rows,
    });
  } catch (err) {
    console.error("GET EXAM RESULTS ERROR:", err);
    res.status(500).json({
      message: "Failed to fetch results",
    });
  }
});

// ================= GET ALL VIOLATIONS =================
router.get("/violations", adminMiddleware, async (req, res) => {
  try {
    const { exam_id } = req.query;

    let query = `
      SELECT s.id as student_id, s.college_id, s.name as student_name,
             e.id as exam_id, e.title as exam_title,
             COUNT(v.id) as violation_count,
             json_agg(
               json_build_object(
                 'type', v.violation_type,
                 'detected_at', v.detected_at
               ) ORDER BY v.detected_at DESC
             ) as violations
      FROM violations v
      JOIN students s ON v.student_id = s.id
      JOIN exams e ON v.exam_id = e.id
    `;

    const params = [];
    if (exam_id) {
      query += ` WHERE v.exam_id = $1`;
      params.push(exam_id);
    }

    query += `
      GROUP BY s.id, s.college_id, s.name, e.id, e.title
      ORDER BY MAX(v.detected_at) DESC
    `;

    const result = await pool.query(query, params);

    res.json({
      violations: result.rows,
    });
  } catch (err) {
    console.error("GET VIOLATIONS ERROR:", err);
    res.status(500).json({
      message: "Failed to fetch violations",
    });
  }
});

// ================= UNLOCK EXAM FOR STUDENT =================
router.post("/unlock-exam", adminMiddleware, async (req, res) => {
  try {
    const { exam_id, student_id, reason } = req.body;

    if (!exam_id || !student_id || !reason) {
      return res.status(400).json({
        message: "exam_id, student_id, and reason are required",
      });
    }

    if (reason.length < 10) {
      return res.status(400).json({
        message: "Reason must be at least 10 characters",
      });
    }

    // Check if exam exists
    const examCheck = await pool.query(`SELECT id FROM exams WHERE id = $1`, [
      exam_id,
    ]);

    if (examCheck.rows.length === 0) {
      return res.status(404).json({
        message: "Exam not found",
      });
    }

    // Check if student exists
    const studentCheck = await pool.query(
      `SELECT id FROM students WHERE id = $1`,
      [student_id]
    );

    if (studentCheck.rows.length === 0) {
      return res.status(404).json({
        message: "Student not found",
      });
    }

    // Update or insert exam_attempts record
    await pool.query(
      `
      INSERT INTO exam_attempts (exam_id, student_id, is_locked, unlocked_by, unlock_reason, unlocked_at)
      VALUES ($1, $2, FALSE, $3, $4, NOW())
      ON CONFLICT (exam_id, student_id)
      DO UPDATE SET
        is_locked = FALSE,
        unlocked_by = $3,
        unlock_reason = $4,
        unlocked_at = NOW()
      `,
      [exam_id, student_id, req.user.id, reason]
    );

    res.json({
      message: "Exam unlocked successfully for student",
      exam_id: exam_id,
      student_id: student_id,
    });
  } catch (err) {
    console.error("UNLOCK EXAM ERROR:", err);
    res.status(500).json({
      message: "Failed to unlock exam",
    });
  }
});

// ================= UPLOAD EXAM DOCUMENT =================
router.post(
  "/upload-exam",
  adminMiddleware,
  upload.single("document"),
  async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({
          message: "No file uploaded",
        });
      }

      const filePath = req.file.path;
      const fileType = path.extname(req.file.originalname).toLowerCase().slice(1);

      try {
        const parsedData = await parseDocument(filePath, fileType);

        // Clean up uploaded file after parsing
        await fs.unlink(filePath).catch(() => {});

        res.json({
          parsed_data: parsedData,
        });
      } catch (parseError) {
        // Clean up file on error
        await fs.unlink(filePath).catch(() => {});

        return res.status(400).json({
          message: parseError.message,
        });
      }
    } catch (err) {
      console.error("UPLOAD EXAM ERROR:", err);
      res.status(500).json({
        message: "Failed to upload exam",
      });
    }
  }
);

// ================= CREATE EXAM FROM DOCUMENT =================
router.post("/create-exam-from-document", adminMiddleware, async (req, res) => {
  const client = await pool.connect();

  try {
    const { title, start_time, end_time, problems } = req.body;

    // Validation
    if (!title || !start_time || !end_time || !problems) {
      return res.status(400).json({
        message: "title, start_time, end_time, and problems are required",
      });
    }

    if (!Array.isArray(problems) || problems.length === 0) {
      return res.status(400).json({
        message: "problems must be a non-empty array",
      });
    }

    // Begin transaction
    await client.query("BEGIN");

    // Insert exam
    const examResult = await client.query(
      `
      INSERT INTO exams (title, start_time, end_time, created_by)
      VALUES ($1, $2, $3, $4)
      RETURNING id
      `,
      [title, start_time, end_time, req.user.id]
    );

    const examId = examResult.rows[0].id;
    let totalTestcases = 0;

    // Insert problems and testcases
    for (const problem of problems) {
      const problemResult = await client.query(
        `
        INSERT INTO problems (exam_id, title, description, constraints)
        VALUES ($1, $2, $3, $4)
        RETURNING id
        `,
        [
          examId,
          problem.title,
          problem.description || "",
          problem.constraints || "",
        ]
      );

      const problemId = problemResult.rows[0].id;

      // Insert testcases
      if (problem.testcases && Array.isArray(problem.testcases)) {
        for (const testcase of problem.testcases) {
          await client.query(
            `
            INSERT INTO testcases (problem_id, input, expected_output, is_hidden)
            VALUES ($1, $2, $3, $4)
            `,
            [
              problemId,
              testcase.input || "",
              testcase.expected_output || "",
              testcase.is_hidden || false,
            ]
          );
          totalTestcases++;
        }
      }
    }

    // Commit transaction
    await client.query("COMMIT");

    res.json({
      message: "Exam created successfully",
      exam: {
        id: examId,
        title: title,
        problems_count: problems.length,
        testcases_count: totalTestcases,
      },
    });
  } catch (err) {
    // Rollback transaction on error
    await client.query("ROLLBACK");
    console.error("CREATE EXAM FROM DOCUMENT ERROR:", err);
    res.status(500).json({
      message: "Failed to create exam",
    });
  } finally {
    client.release();
  }
});

module.exports = router;