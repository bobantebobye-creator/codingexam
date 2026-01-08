import { useState } from "react";
import StudentLogin from "./pages/StudentLogin";
import StudentDashboard from "./pages/StudentDashboard";
import ExamSession from "./pages/ExamSession";
import AdminLogin from "./pages/admin/AdminLogin";
import AdminDashboard from "./pages/admin/AdminDashboard";

function App() {
  const [view, setView] = useState("student-login"); // 'student-login', 'student-dashboard', 'exam-session', 'admin-login', 'admin-dashboard'
  const [selectedExam, setSelectedExam] = useState(null);

  // Check for existing tokens
  const studentToken = localStorage.getItem("studentToken");
  const adminToken = localStorage.getItem("adminToken");

  // Initialize view based on existing tokens
  if (view === "student-login" && studentToken) {
    setView("student-dashboard");
  }
  if (view === "admin-login" && adminToken) {
    setView("admin-dashboard");
  }

  // Student Login
  if (view === "student-login") {
    return (
      <div>
        <StudentLogin onLogin={() => setView("student-dashboard")} />
        <div className="fixed bottom-4 right-4">
          <button
            onClick={() => setView("admin-login")}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition"
          >
            Admin Login
          </button>
        </div>
      </div>
    );
  }

  // Admin Login
  if (view === "admin-login") {
    return (
      <div>
        <AdminLogin onLoginSuccess={() => setView("admin-dashboard")} />
      </div>
    );
  }

  // Admin Dashboard
  if (view === "admin-dashboard") {
    return <AdminDashboard />;
  }

  // Student Dashboard
  if (view === "student-dashboard") {
    return (
      <StudentDashboard
        onSelectExam={(examId) => {
          setSelectedExam(examId);
          setView("exam-session");
        }}
      />
    );
  }

  // Exam Session
  if (view === "exam-session" && selectedExam) {
    return (
      <ExamSession
        examId={selectedExam}
        onExit={() => {
          setSelectedExam(null);
          setView("student-dashboard");
        }}
      />
    );
  }

  // Default fallback
  return <StudentLogin onLogin={() => setView("student-dashboard")} />;
}

export default App;