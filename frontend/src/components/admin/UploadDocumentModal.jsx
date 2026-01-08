import { useState } from "react";

function UploadDocumentModal({ onClose, onSuccess }) {
  const [file, setFile] = useState(null);
  const [parsedData, setParsedData] = useState(null);
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [phase, setPhase] = useState("upload"); // 'upload' or 'preview'

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    if (selectedFile) {
      const ext = selectedFile.name.split(".").pop().toLowerCase();
      if (["json", "pdf", "docx"].includes(ext)) {
        setFile(selectedFile);
        setError("");
      } else {
        setError("Only JSON, PDF, and DOCX files are allowed");
        setFile(null);
      }
    }
  };

  const handleUploadAndParse = async () => {
    if (!file) {
      setError("Please select a file");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const formData = new FormData();
      formData.append("document", file);

      const token = localStorage.getItem("adminToken");
      const response = await fetch(
        "http://localhost:5000/api/admin/upload-exam",
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
          },
          body: formData,
        }
      );

      const data = await response.json();

      if (response.ok) {
        setParsedData(data.parsed_data);
        setPhase("preview");
      } else {
        setError(data.message || "Failed to parse document");
      }
    } catch (err) {
      setError("Failed to connect to server");
    } finally {
      setLoading(false);
    }
  };

  const handleCreateExam = async () => {
    if (!startTime || !endTime) {
      setError("Please set start time and end time");
      return;
    }

    if (new Date(endTime) <= new Date(startTime)) {
      setError("End time must be after start time");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const token = localStorage.getItem("adminToken");
      const response = await fetch(
        "http://localhost:5000/api/admin/create-exam-from-document",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            ...parsedData,
            start_time: startTime,
            end_time: endTime,
          }),
        }
      );

      const data = await response.json();

      if (response.ok) {
        onSuccess();
      } else {
        setError(data.message || "Failed to create exam");
      }
    } catch (err) {
      setError("Failed to connect to server");
    } finally {
      setLoading(false);
    }
  };

  const updateProblemTitle = (index, newTitle) => {
    const updated = { ...parsedData };
    updated.problems[index].title = newTitle;
    setParsedData(updated);
  };

  const updateExamTitle = (newTitle) => {
    const updated = { ...parsedData };
    updated.title = newTitle;
    setParsedData(updated);
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 overflow-y-auto">
      <div className="bg-white rounded-lg p-8 max-w-4xl w-full mx-4 my-8">
        {/* Upload Phase */}
        {phase === "upload" && (
          <div>
            <h2 className="text-2xl font-bold text-gray-800 mb-6">
              Upload Exam Document
            </h2>

            <div className="space-y-4">
              <div>
                <label className="block text-gray-700 font-medium mb-2">
                  Select Document
                </label>
                <input
                  type="file"
                  accept=".json,.pdf,.docx"
                  onChange={handleFileChange}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <p className="text-sm text-gray-500 mt-2">
                  Supported formats: JSON, PDF, DOCX
                </p>
              </div>

              {file && (
                <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                  <p className="text-sm text-gray-700">
                    <strong>Selected file:</strong> {file.name}
                  </p>
                </div>
              )}

              {error && (
                <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
                  {error}
                </div>
              )}

              <div className="flex space-x-4">
                <button
                  onClick={handleUploadAndParse}
                  disabled={loading || !file}
                  className="flex-1 bg-green-600 text-white py-2 px-4 rounded-lg hover:bg-green-700 transition disabled:bg-green-300"
                >
                  {loading ? "Parsing..." : "Upload & Parse"}
                </button>
                <button
                  onClick={onClose}
                  className="flex-1 bg-gray-300 text-gray-700 py-2 px-4 rounded-lg hover:bg-gray-400 transition"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Preview Phase */}
        {phase === "preview" && parsedData && (
          <div>
            <h2 className="text-2xl font-bold text-gray-800 mb-6">
              Preview & Configure Exam
            </h2>

            <div className="space-y-6 max-h-96 overflow-y-auto mb-6">
              {/* Exam Title */}
              <div>
                <label className="block text-gray-700 font-medium mb-2">
                  Exam Title
                </label>
                <input
                  type="text"
                  value={parsedData.title}
                  onChange={(e) => updateExamTitle(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {/* Problems */}
              <div>
                <h3 className="text-lg font-semibold text-gray-700 mb-3">
                  Problems ({parsedData.problems.length})
                </h3>
                {parsedData.problems.map((problem, idx) => (
                  <div key={idx} className="bg-gray-50 p-4 rounded-lg mb-3">
                    <input
                      type="text"
                      value={problem.title}
                      onChange={(e) => updateProblemTitle(idx, e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded mb-2 font-medium"
                    />
                    <p className="text-sm text-gray-600 mb-2">
                      {problem.description.substring(0, 100)}...
                    </p>
                    <p className="text-xs text-gray-500">
                      {problem.testcases.length} testcase(s)
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Exam Times */}
            <div className="grid grid-cols-2 gap-4 mb-4">
              <div>
                <label className="block text-gray-700 font-medium mb-2">
                  Start Time
                </label>
                <input
                  type="datetime-local"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-gray-700 font-medium mb-2">
                  End Time
                </label>
                <input
                  type="datetime-local"
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            {error && (
              <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
                {error}
              </div>
            )}

            <div className="flex space-x-4">
              <button
                onClick={handleCreateExam}
                disabled={loading}
                className="flex-1 bg-blue-600 text-white py-2 px-4 rounded-lg hover:bg-blue-700 transition disabled:bg-blue-300"
              >
                {loading ? "Creating..." : "Create Exam"}
              </button>
              <button
                onClick={onClose}
                className="flex-1 bg-gray-300 text-gray-700 py-2 px-4 rounded-lg hover:bg-gray-400 transition"
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default UploadDocumentModal;
