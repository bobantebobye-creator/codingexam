import { useEffect, useState } from "react";

function ProblemList({ examId, onBack ,onSelectProblem }) {
  const [problems, setProblems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchProblems = async () => {
      try {
        const token = localStorage.getItem("studentToken");

        const res = await fetch(
          `http://localhost:5000/api/student/exams/${examId}/problems`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        const data = await res.json();

        if (!res.ok) {
          setError(data.message || "Failed to load problems");
          return;
        }

        setProblems(data);
      } catch (err) {
        setError("Server error");
      } finally {
        setLoading(false);
      }
    };

    fetchProblems();
  }, [examId]);

  return (
    <div className="min-h-screen bg-slate-100 p-6">
      <button
        onClick={onBack}
        className="mb-4 text-blue-600 hover:underline"
      >
        ← Back to Exams
      </button>

      <h1 className="text-2xl font-bold text-slate-800">
        Problems
      </h1>

      {loading && <p className="mt-4">Loading problems...</p>}
      {error && <p className="mt-4 text-red-500">{error}</p>}

      <div className="mt-6 space-y-4">
        {problems.map((problem, index) => (
          <div
            key={problem.id}
            onClick={() => onSelectProblem(problem.id)}
            className="cursor-pointer bg-white p-6 rounded-xl shadow hover:shadow-lg transition"
          >
            <h2 className="text-lg font-semibold text-slate-800">
              {index + 1}. {problem.title}
            </h2>
            <p className="mt-2 text-slate-600 line-clamp-2">
              {problem.description}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

export default ProblemList;