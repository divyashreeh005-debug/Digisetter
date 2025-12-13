import React, { useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";

const PromptBased = () => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    subject: "",
    topic: "",
    difficulty: "medium",
    course_code: "",
    qp_code: "",
  });
  const [loading, setLoading] = useState(false);
  const [questions, setQuestions] = useState([]);
  const [pdfUrl, setPdfUrl] = useState("");
  const [error, setError] = useState("");

  const handleChange = (e) => {
    setFormData(prev => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setQuestions([]);
    setPdfUrl("");
    setError("");

    try {
      const res = await axios.post("http://127.0.0.1:8000/api/generate-prompt/", formData, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem("access_token")}`,
        },
      });

      setQuestions(res.data.questions);
      setPdfUrl(res.data.pdf_url);
    } catch (err) {
      setError(err.response?.data?.error || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {loading && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          width: '100vw',
          height: '100vh',
          backgroundColor: 'rgba(255, 255, 255, 0.7)',
          backdropFilter: 'blur(3px)',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          zIndex: 9999
        }}>
          <img src="/generating.gif" alt="Generating..." style={{ width: '100px' }} />
        </div>
      )}

      <div className="min-h-screen bg-cover bg-center flex items-center justify-center">
        <div className="container max-w-2xl p-6 shadow-lg rounded" style={{ backgroundColor: "rgba(255, 255, 255, 0.1)", border: "1px solid #ccc" }}>
          <h2 className="text-2xl font-bold mb-4 text-center">Prompt Based Questions</h2>

          <form onSubmit={handleSubmit} className="space-y-4">
            <input type="text" name="subject" placeholder="Subject" required className="w-full p-2 border rounded"
              value={formData.subject} onChange={handleChange} />

            <input type="text" name="topic" placeholder="Topic" required className="w-full p-2 border rounded"
              value={formData.topic} onChange={handleChange} />

            <select name="difficulty" value={formData.difficulty} onChange={handleChange} className="w-full p-2 border rounded">
              <option value="easy">Easy</option>
              <option value="medium">Medium</option>
              <option value="hard">Hard</option>
            </select>

            <input type="text" name="course_code" placeholder="Course Code" className="w-full p-2 border rounded"
              value={formData.course_code} onChange={handleChange} />

            <input type="text" name="qp_code" placeholder="QP Code" className="w-full p-2 border rounded"
              value={formData.qp_code} onChange={handleChange} />

            <button type="submit" className="bg-black text-white px-4 py-2 rounded" disabled={loading}>
              {loading ? "Generating..." : "Generate Questions"}
            </button>
          </form>

          {error && <p className="text-red-500 mt-4">{error}</p>}

          {questions.length > 0 && (
            <div className="mt-6">
              <h3 className="text-xl font-semibold mb-2">Generated Questions:</h3>
              <ul className="space-y-2 list-decimal list-inside">
                {questions.map((q, idx) => (
                  <li key={idx}>
                    [{q.marks}M] {q.question_text}
                  </li>
                ))}
              </ul>
              {pdfUrl && (
                <a href={`http://localhost:8000${pdfUrl}`} download="Exam_Paper.pdf" className="mt-6 inline-block text-blue-700 underline">
                  Download PDF
                </a>
              )}
            </div>
          )}

          <div className="d-flex justify-content-center mt-3">
            <button onClick={() => navigate(-1)} className="bg-black text-white px-4 py-2 rounded mt-4">
              Back
            </button>
          </div>
        </div>
      </div>
    </>
  );
};

export default PromptBased;
