import { useEffect, useState } from "react";

function StudentDashboard({ onSelectExam }) {
  const [exams, setExams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchExams = async () => {
      try {
        const token = localStorage.getItem("studentToken");

        const res = await fetch("http://localhost:5000/api/student/exams", {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        const data = await res.json();

        if (!res.ok) {
          setError(data.message || "Failed to load exams");
          return;
        }

        setExams(data.exams || []);
      } catch (err) {
        setError("Server error");
      } finally {
        setLoading(false);
      }
    };

    fetchExams();
  }, []);

  return (
    <div className="min-h-screen bg-slate-100 p-6">
      <h1 className="text-2xl font-bold text-slate-800">
        Student Dashboard
      </h1>
      <p className="text-slate-500 mt-1">
        Available Coding Exams
      </p>

      {loading && <p className="mt-6">Loading exams...</p>}
      {error && <p className="mt-6 text-red-500">{error}</p>}

      {!loading && !error && exams.length === 0 && (
        <div className="mt-6 bg-white p-8 rounded-xl shadow text-center">
          <p className="text-gray-600">No exams available at this time</p>
        </div>
      )}

      <div className="mt-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {exams.map((exam) => (
          <div
            key={exam.id}
            onClick={() => onSelectExam(exam.id)}
            className="cursor-pointer bg-white p-6 rounded-xl shadow hover:shadow-lg transition"
          >
            <h2 className="text-lg font-semibold text-slate-800">
              {exam.title}
            </h2>

            <button className="mt-4 w-full bg-green-600 text-white py-2 px-4 rounded-lg hover:bg-green-700 transition">
              Start Exam
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

export default StudentDashboard;