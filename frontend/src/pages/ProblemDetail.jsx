import { useEffect, useState } from "react";
import Editor from "@monaco-editor/react";

function ProblemDetail({ problemId, onBack }) {
  const [problem, setProblem] = useState(null);
  const [testcases, setTestcases] = useState([]);
  const [code, setCode] = useState(
    `def run(input_data):\n    # Write your code here\n    pass`
  );

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);
  const [submitError, setSubmitError] = useState("");

  const [violations, setViolations] = useState(0);

  // ---------------- FETCH PROBLEM ----------------
  useEffect(() => {
    const fetchProblem = async () => {
      try {
        const token = localStorage.getItem("studentToken");

        const res = await fetch(
          `http://localhost:5000/api/student/problems/${problemId}`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        const data = await res.json();

        if (!res.ok) {
          setError(data.message || "Failed to load problem");
          return;
        }

        setProblem(data.problem);
        setTestcases(data.sample_testcases);
      } catch (err) {
        setError("Server error");
      } finally {
        setLoading(false);
      }
    };

    fetchProblem();
  }, [problemId]);

  // ---------------- ANTI CHEAT ----------------
  const handleViolation = (reason) => {
    setViolations((prev) => {
      const count = prev + 1;

      alert(`⚠️ Anti-Cheat Warning (${count}/2)\nReason: ${reason}`);

      if (count >= 2) {
        alert("❌ Multiple violations detected. Auto-submitting code.");
        handleSubmit(true);
      }

      return count;
    });
  };

  // Fullscreen enforcement
  useEffect(() => {
    const enterFullscreen = () => {
      if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen().catch(() => {});
      }
    };

    enterFullscreen();

    const onFullscreenChange = () => {
      if (!document.fullscreenElement) {
        handleViolation("Exited fullscreen");
      }
    };

    document.addEventListener("fullscreenchange", onFullscreenChange);
    return () =>
      document.removeEventListener("fullscreenchange", onFullscreenChange);
  }, []);

  // Tab / window switch detection
  useEffect(() => {
    const onVisibilityChange = () => {
      if (document.hidden) {
        handleViolation("Tab or window switched");
      }
    };

    document.addEventListener("visibilitychange", onVisibilityChange);
    return () =>
      document.removeEventListener(
        "visibilitychange",
        onVisibilityChange
      );
  }, []);

  // ---------------- SUBMIT CODE ----------------
  const handleSubmit = async (auto = false) => {
    if (submitting) return;

    setSubmitting(true);
    setSubmitError("");
    setResult(null);

    try {
      const token = localStorage.getItem("studentToken");

      const res = await fetch("http://localhost:5000/api/submissions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          problem_id: problemId,
          language: "python",
          code: code,
          auto_submitted: auto,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setSubmitError(data.message || "Submission failed");
        return;
      }

      setResult(data.evaluation);
    } catch (err) {
      setSubmitError("Server error during submission");
    } finally {
      setSubmitting(false);
    }
  };

  // ---------------- RENDER ----------------
  if (loading) return <p className="p-6">Loading...</p>;
  if (error) return <p className="p-6 text-red-500">{error}</p>;

  return (
    <div className="min-h-screen bg-slate-100 p-6">
      <button
        onClick={onBack}
        className="mb-2 text-blue-600 hover:underline"
      >
        ← Back to Problems
      </button>

      <div className="mb-4 text-sm text-red-600">
        Anti-Cheat Violations: {violations}/2
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* LEFT */}
        <div className="bg-white rounded-xl shadow p-6 overflow-auto">
          <h1 className="text-2xl font-bold text-slate-800">
            {problem.title}
          </h1>

          <p className="mt-4 text-slate-700 whitespace-pre-line">
            {problem.description}
          </p>

          <h3 className="mt-6 font-semibold">Sample Testcases</h3>
          <div className="mt-2 space-y-2">
            {testcases.map((tc, idx) => (
              <div
                key={idx}
                className="bg-slate-100 p-3 rounded text-sm"
              >
                <strong>Input:</strong>
                <pre>{tc.input}</pre>
                <strong>Output:</strong>
                <pre>{tc.expected_output}</pre>
              </div>
            ))}
          </div>
        </div>

        {/* RIGHT */}
        <div className="bg-white rounded-xl shadow flex flex-col">
          <Editor
            height="70vh"
            defaultLanguage="python"
            theme="vs-dark"
            value={code}
            onChange={(v) => setCode(v)}
            options={{ minimap: { enabled: false } }}
          />

          <div className="p-4 bg-slate-900 flex justify-end">
            <button
              onClick={() => handleSubmit(false)}
              disabled={submitting}
              className="bg-green-600 text-white px-6 py-2 rounded-lg font-semibold hover:bg-green-700 disabled:opacity-50"
            >
              {submitting ? "Submitting..." : "Submit Code"}
            </button>
          </div>
        </div>
      </div>

      {/* RESULT */}
      {submitError && (
        <div className="mt-6 text-red-600 font-medium">
          {submitError}
        </div>
      )}

      {result && (
        <div className="mt-6 bg-white rounded-xl shadow p-6">
          <h2 className="text-xl font-bold">
            Score: {result.score}%
          </h2>

          <div className="mt-4 space-y-3">
            {result.results.map((r, i) => (
              <div
                key={i}
                className={`p-3 rounded ${
                  r.passed ? "bg-green-100" : "bg-red-100"
                }`}
              >
                Testcase {r.testcase}:{" "}
                {r.passed ? "Passed ✅" : "Failed ❌"}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default ProblemDetail;
