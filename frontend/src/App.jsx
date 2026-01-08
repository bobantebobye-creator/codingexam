import { useState } from "react";
import StudentLogin from "./pages/StudentLogin";
import StudentDashboard from "./pages/StudentDashboard";
import ExamSession from "./pages/ExamSession";

function App() {
  const [loggedIn, setLoggedIn] = useState(
    !!localStorage.getItem("studentToken")
  );
  const [selectedExam, setSelectedExam] = useState(null);

  if (!loggedIn) {
    return <StudentLogin onLogin={() => setLoggedIn(true)} />;
  }

  if (selectedExam) {
    return (
      <ExamSession
        examId={selectedExam}
        onExit={() => setSelectedExam(null)}
      />
    );
  }

  return (
    <StudentDashboard
      onSelectExam={(examId) => setSelectedExam(examId)}
    />
  );
}

export default App;