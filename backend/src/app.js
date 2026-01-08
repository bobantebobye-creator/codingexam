const express = require("express");
const cors = require("cors");

const studentRoutes = require("./routes/studentRoutes");
const adminRoutes = require("./routes/adminRoutes")
const examRoutes = require("./routes/examRoutes");
const problemRoutes = require("./routes/problemRoutes");
const testcaseRoutes = require("./routes/testcaseRoutes");
const studentExamRoutes = require("./routes/studentExamRoutes");
const submissionRoutes = require("./routes/submissionRoutes");

const app = express();

app.use(
  cors({
    origin: "http://localhost:5173",
    credentials: true,
  })
)
app.use(express.json());

app.use("/api/students", studentRoutes);
app.use("/api/admin",adminRoutes)
app.use("/api/exams", examRoutes);
app.use("/api/problems", problemRoutes);
app.use("/api/testcases", testcaseRoutes);
app.use("/api/student", studentExamRoutes);
app.use("/api/submissions", submissionRoutes);

app.get("/", (req, res) => {
  res.send("Backend running in DEV mode 🚀");
});

module.exports = app;
