
import React, { useState, useEffect } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";

const GenerateFromSyllabus = () => {
  const navigate = useNavigate();

  const [fileOptions, setFileOptions] = useState([]);

  const [formData, setFormData] = useState({
    filename: "",
    filetype: "pdf",
    subject: "",
    difficulty: "medium",
    course_code: "",
    qp_code: "",
  });

  const [loading, setLoading] = useState(false);
  const [questions, setQuestions] = useState([]);
  const [pdfUrl, setPdfUrl] = useState("");
  const [error, setError] = useState("");

  // 🔁 Fetch files uploaded by current user
  useEffect(() => {
    const fetchFiles = async () => {
      try {
        const token = localStorage.getItem("access_token");
        const res = await axios.get(
          `http://127.0.0.1:8000/api/get_user_files/?filetype=${formData.filetype}`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );
        setFileOptions(res.data.filenames);
      } catch (err) {
        console.error("⚠️ Failed to fetch user files", err);
        setFileOptions([]); // fallback to empty
      }
    };

    fetchFiles();
  }, [formData.filetype]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    setQuestions([]);
    setPdfUrl();

    try {
      const res = await axios.post(
        "http://127.0.0.1:8000/api/auto_generate_from_syllabus/",
        formData,
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("access_token")}`,
          },
        }
      );

      setQuestions(res.data.questions);
      setPdfUrl(res.data.pdf_url);
    } catch (err) {
      setError(err.response?.data?.error || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  const renderQuestionsByMarks = (markValue) => {
    return questions
      .filter(
        (q) =>
          q.marks === markValue &&
          q.question_text &&
          q.question_text.trim() !== ""
      )
      .map((q, idx) => (
        <li key={idx} className="border p-3 rounded my-2 bg-gray-50">
          <span className="font-semibold">{markValue}-mark:</span>{" "}
          {q.question_text}
        </li>
      ));
  };

  return (
    <>
      {loading && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            width: "100vw",
            height: "100vh",
            backgroundColor: "rgba(255, 255, 255, 0.7)",
            backdropFilter: "blur(3px)",
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            zIndex: 9999,
          }}
        >
          <img
            src="/generating.gif"
            alt="Generating..."
            style={{ width: "100px" }}
          />
        </div>
      )}

      <div className="min-h-screen bg-cover bg-center flex items-center justify-center">
        <div
          className="container max-w-2xl p-6 shadow-lg rounded"
          style={{
            backgroundColor: "rgba(255, 255, 255, 0.1)",
            border: "1px solid #ccc",
          }}
        >
          <h2 className="text-2xl font-bold mb-4 text-center">
            Generate Questions from Syllabus
          </h2>

          <form onSubmit={handleSubmit} className="space-y-4">
            <select
              name="filename"
              className="w-full p-2 border rounded"
              value={formData.filename}
              onChange={handleChange}
              required
            >
              <option value="">Select a file</option>
              {[...new Set(fileOptions)].length > 0 ? (
                [...new Set(fileOptions)].map((filename, idx) => (
                  <option key={idx} value={filename}>
                    {filename}
                  </option>
                ))
              ) : (
                <option value="">No uploaded files found</option>
              )}
            </select>

            <select
              name="filetype"
              className="w-full p-2 border rounded"
              value={formData.filetype}
              onChange={handleChange}
            >
              <option value="pdf">PDF</option>
              <option value="docx">DOCX</option>
            </select>

            <input
              type="text"
              name="subject"
              placeholder="Subject"
              className="w-full p-2 border rounded"
              value={formData.subject}
              onChange={handleChange}
              required
            />

            <select
              name="difficulty"
              className="w-full p-2 border rounded"
              value={formData.difficulty}
              onChange={handleChange}
            >
              <option value="easy">Easy</option>
              <option value="medium">Medium</option>
              <option value="hard">Hard</option>
            </select>

            <input
              type="text"
              name="course_code"
              placeholder="Course Code"
              className="w-full p-2 border rounded"
              value={formData.course_code}
              onChange={handleChange}
            />

            <input
              type="text"
              name="qp_code"
              placeholder="QP Code"
              className="w-full p-2 border rounded"
              value={formData.qp_code}
              onChange={handleChange}
            />

            <button
              type="submit"
              className="bg-black text-white px-4 py-2 rounded w-full"
              disabled={loading}
            >
              {loading ? "Generating..." : "Generate Questions"}
            </button>
          </form>

          {error && (
            <p className="text-red-600 mt-4 text-center">{error}</p>
          )}

          {questions.length > 0 && (
            <div className="mt-6">
              <h3 className="text-xl font-semibold mb-2">
                Generated Questions:
              </h3>
              <ul>
                <li>
                  <h4 className="text-lg font-bold mt-4 mb-2">
                    2-Mark Questions
                  </h4>
                  {renderQuestionsByMarks(2)}
                </li>
                <li>
                  <h4 className="text-lg font-bold mt-4 mb-2">
                    5-Mark Questions
                  </h4>
                  {renderQuestionsByMarks(5)}
                </li>
                <li>
                  <h4 className="text-lg font-bold mt-4 mb-2">
                    10-Mark Questions
                  </h4>
                  {renderQuestionsByMarks(10)}
                </li>
              </ul>

              {pdfUrl && (
                <a
                  href={`http://localhost:8000${pdfUrl}`}
                  download="Exam_Paper.pdf"
                  className="mt-6 inline-block text-blue-700 underline"
                >
                  Download PDF
                </a>
              )}
            </div>
          )}

          <div className="d-flex justify-content-center mt-3">
            <button
              onClick={() => navigate(-1)}
              className="bg-black text-white px-4 py-2 rounded"
            >
              Back
            </button>
          </div>
        </div>
      </div>
    </>
  );
};

export default GenerateFromSyllabus;
