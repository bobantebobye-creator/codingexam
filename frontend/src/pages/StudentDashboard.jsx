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

        setExams(data);
      } catch (err) {
        setError("Server error");
      } finally {
        setLoading(false);
      }
    };

    fetchExams();
  }, []);

  const getStatus = (start, end) => {
    const now = new Date();
    if (now < new Date(start)) return "Upcoming";
    if (now > new Date(end)) return "Ended";
    return "Ongoing";
  };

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

      <div className="mt-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {exams.map((exam) => {
          const status = getStatus(exam.start_time, exam.end_time);

          return (
            <div
              key={exam.id}
              onClick={() => onSelectExam(exam.id)}
              className="cursor-pointer bg-white p-6 rounded-xl shadow hover:shadow-lg transition"
            >
              <h2 className="text-lg font-semibold text-slate-800">
                {exam.title}
              </h2>

              <p className="text-sm text-slate-500 mt-2">
                Start: {new Date(exam.start_time).toLocaleString()}
              </p>
              <p className="text-sm text-slate-500">
                End: {new Date(exam.end_time).toLocaleString()}
              </p>

              <span
                className={`inline-block mt-4 px-3 py-1 text-sm rounded-full ${
                  status === "Ongoing"
                    ? "bg-green-100 text-green-700"
                    : status === "Upcoming"
                    ? "bg-blue-100 text-blue-700"
                    : "bg-red-100 text-red-700"
                }`}
              >
                {status}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default StudentDashboard;