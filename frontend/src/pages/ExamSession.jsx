import { useEffect, useState } from "react";
import ProblemList from "./ProblemList";
import ProblemDetail from "./ProblemDetail";

function ExamSession({ examId, onExit }) {
  const [selectedProblem, setSelectedProblem] = useState(null);
  const [violations, setViolations] = useState(0);
  const [examEnded, setExamEnded] = useState(false);
  const [finalScore, setFinalScore] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  // ================= FULLSCREEN CONTROL =================
  const requestFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
    }
  };

  useEffect(() => {
    requestFullscreen();

    const onFullscreenChange = () => {
      if (!document.fullscreenElement && !examEnded) {
        registerViolation("Exited fullscreen");
      }
    };

    const onVisibilityChange = () => {
      if (document.hidden && !examEnded) {
        registerViolation("Tab or window switched");
      }
    };

    document.addEventListener("fullscreenchange", onFullscreenChange);
    document.addEventListener("visibilitychange", onVisibilityChange);

    return () => {
      document.removeEventListener("fullscreenchange", onFullscreenChange);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [examEnded]);

  // ================= VIOLATIONS =================
  const registerViolation = async (reason) => {
    const newCount = violations + 1;
    setViolations(newCount);

    // Determine violation type
    const violationType = reason.includes("fullscreen")
      ? "FULLSCREEN_EXIT"
      : "TAB_SWITCH";

    // Send violation to backend immediately
    try {
      const token = localStorage.getItem("studentToken");
      const response = await fetch(
        `http://localhost:5000/api/student/exams/${examId}/violations`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ violation_type: violationType }),
        }
      );

      const data = await response.json();

      alert(`⚠️ Violation ${data.violation_count}/2\nReason: ${reason}`);

      if (data.should_auto_submit) {
        autoSubmitExam();
      }
    } catch (error) {
      console.error("Failed to record violation:", error);
      // Still show local alert even if backend fails
      alert(`⚠️ Violation ${newCount}/2\nReason: ${reason}`);

      // Local fallback for auto-submit
      if (newCount >= 2) {
        autoSubmitExam();
      }
    }
  };

  // ================= SUBMIT EXAM =================
  const submitExam = async (auto) => {
    if (submitting || examEnded) return;

    setSubmitting(true);

    try {
      const token = localStorage.getItem("studentToken");

      const res = await fetch(
        `http://localhost:5000/api/student/exams/${examId}/submit`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            auto_submitted: auto,
          }),
        }
      );

      const data = await res.json();

      if (!res.ok) {
        alert(data.message || "Exam submission failed");
        return;
      }

      setFinalScore(data.total_score);
      setExamEnded(true);
      document.exitFullscreen();
    } catch (err) {
      alert("Error submitting exam");
    } finally {
      setSubmitting(false);
    }
  };

  const autoSubmitExam = () => {
    alert("❌ Exam auto-submitted due to violations");
    submitExam(true);
  };

  // ================= FINAL SCREEN =================
  if (examEnded) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-100">
        <div className="bg-white p-8 rounded-xl shadow-lg text-center">
          <h1 className="text-2xl font-bold">Exam Finished</h1>
          <p className="mt-4 text-lg">
            Final Score: <strong>{finalScore}</strong>
          </p>
          <button
            onClick={onExit}
            className="mt-6 bg-blue-600 text-white px-6 py-2 rounded-lg"
          >
            Exit
          </button>
        </div>
      </div>
    );
  }

  // ================= ACTIVE EXAM =================
  return (
    <div className="min-h-screen bg-slate-100 p-4">
      <div className="mb-2 text-sm text-red-600">
        Violations: {violations}/2
      </div>

      {selectedProblem ? (
        <ProblemDetail
          problemId={selectedProblem}
          onBack={() => setSelectedProblem(null)}
        />
      ) : (
        <ProblemList
          examId={examId}
          onSelectProblem={(pid) => setSelectedProblem(pid)}
          onBack={() => submitExam(false)}
        />
      )}
    </div>
  );
}

export default ExamSession;
