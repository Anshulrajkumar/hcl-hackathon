import React, { useState, useEffect } from "react";
import axios from "axios";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import SkillsInput from "./components/SkillsInput";
import ResumeUpload from "./components/ResumeUpload";
import ResumeTable from "./components/ResumeTable";
import ShortlistAction from "./components/ShortlistAction";
import Dashboard from "./components/Dashboard";
import CandidateDetail from "./components/CandidateDetail";
import "./App.css";

const API_BASE = "http://localhost:8000/api";

function App() {
  const [sessionId, setSessionId] = useState(null);
  const [skills, setSkills] = useState([]);
  const [resumes, setResumes] = useState([]);
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState(1); // 1: Skills, 2: Upload, 3: Results
  const [selectedCandidate, setSelectedCandidate] = useState(null);
  const [viewCandidate, setViewCandidate] = useState(null);
  const [darkMode, setDarkMode] = useState(() => {
    return localStorage.getItem("darkMode") === "true";
  });
  const [showDashboard, setShowDashboard] = useState(true);

  // Dark mode effect
  useEffect(() => {
    document.documentElement.setAttribute("data-theme", darkMode ? "dark" : "light");
    localStorage.setItem("darkMode", darkMode);
  }, [darkMode]);

  // Step 1: Submit Skills
  const handleSkillsSubmit = async (skillsList) => {
    try {
      setLoading(true);
      const res = await axios.post(`${API_BASE}/skills/json`, {
        session_id: sessionId,
        skills: skillsList,
      });
      setSessionId(res.data.session_id);
      setSkills(res.data.skills);
      setStep(2);
      toast.success(`${res.data.skills.length} skills saved!`);
    } catch (err) {
      console.error("Skills save error:", err);
      const msg = err.response?.data?.detail || err.message || "Unknown error";
      toast.error(`Failed to save skills: ${msg}`);
    } finally {
      setLoading(false);
    }
  };

  // Step 2: Upload Resumes
  const handleUpload = async (files) => {
    try {
      setLoading(true);
      const formData = new FormData();
      formData.append("session_id", sessionId);
      for (let file of files) {
        formData.append("files", file);
      }
      const res = await axios.post(`${API_BASE}/upload`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      setResumes(res.data.resumes);
      setStep(3);
      toast.success(`${res.data.uploaded_count} resumes processed!`);

      // Trigger AI analysis in background
      try {
        await axios.post(`${API_BASE}/analyze/${res.data.session_id}`);
        toast.info("AI analysis started...");
        // Poll for AI results
        pollForAIResults(res.data.session_id);
      } catch (aiErr) {
        console.warn("AI analysis trigger failed:", aiErr);
      }
    } catch (err) {
      toast.error(err.response?.data?.detail || "Upload failed.");
    } finally {
      setLoading(false);
    }
  };

  // Poll for AI analysis results
  const pollForAIResults = (sid) => {
    let attempts = 0;
    const maxAttempts = 20; // Poll for up to ~60 seconds
    const interval = setInterval(async () => {
      attempts++;
      try {
        const res = await axios.get(`${API_BASE}/resumes/${sid}`);
        const allAnalyzed = res.data.resumes.every(
          (r) => r.ai_analysis !== null && r.ai_analysis !== undefined
        );
        setResumes(res.data.resumes);
        if (allAnalyzed || attempts >= maxAttempts) {
          clearInterval(interval);
          if (allAnalyzed) {
            const hasErrors = res.data.resumes.some((r) => r.ai_analysis?.error);
            if (hasErrors) {
              toast.warn("AI analysis completed with some errors (quota may be exceeded)");
            } else {
              toast.success("AI analysis complete!");
            }
          } else {
            toast.info("AI analysis is still processing...");
          }
        }
      } catch {
        clearInterval(interval);
      }
    }, 3000);
  };

  // Step 4: Shortlist Candidate
  const handleShortlist = async (shortlistData) => {
    try {
      setLoading(true);
      const res = await axios.post(`${API_BASE}/shortlist`, {
        session_id: sessionId,
        ...shortlistData,
      });
      toast.success(res.data.message);
      setSelectedCandidate(null);
      // Refresh resumes
      const updated = await axios.get(`${API_BASE}/resumes/${sessionId}`);
      setResumes(updated.data.resumes);
    } catch (err) {
      toast.error("Failed to shortlist candidate.");
    } finally {
      setLoading(false);
    }
  };

  // Retry AI Analysis
  const handleRetryAI = async () => {
    if (!sessionId) return;
    try {
      toast.info("Retrying AI analysis...");
      await axios.post(`${API_BASE}/analyze/${sessionId}`);
      pollForAIResults(sessionId);
    } catch (err) {
      console.error("AI retry error:", err);
      toast.error("Failed to trigger AI analysis.");
    }
  };

  // Bulk Shortlist handler
  const handleBulkShortlist = async (candidates) => {
    try {
      setLoading(true);
      let count = 0;
      for (const candidate of candidates) {
        try {
          await axios.post(`${API_BASE}/shortlist`, {
            session_id: sessionId,
            file_id: candidate.file_id,
            interview_date: new Date(Date.now() + 7 * 86400000).toISOString().split("T")[0],
            interview_time: "10:00",
            duration_minutes: 30,
            interviewer_name: "HR Team",
          });
          count++;
        } catch (err) {
          // skip individual failures
        }
      }
      toast.success(`${count} candidate(s) shortlisted!`);
      // Refresh resumes
      const updated = await axios.get(`${API_BASE}/resumes/${sessionId}`);
      setResumes(updated.data.resumes);
    } catch (err) {
      toast.error("Bulk shortlist failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={`app ${darkMode ? "dark" : ""}`}>
      <ToastContainer position="top-right" autoClose={3000} theme={darkMode ? "dark" : "light"} />

      {/* Header */}
      <header className="header">
        <div className="header-content">
          <h1>Resume Screening AI</h1>
          <p>First Level Resume Screening • AI Hackathon Lucknow 2026</p>
        </div>
        <button
          className="dark-toggle"
          onClick={() => setDarkMode((d) => !d)}
          title={darkMode ? "Switch to Light Mode" : "Switch to Dark Mode"}
        >
          {darkMode ? "Light" : "Dark"}
        </button>
      </header>

      {/* Progress Steps */}
      <div className="steps-bar">
        <div className={`step ${step >= 1 ? "active" : ""}`}>
          <span className="step-num">1</span> Enter Skills
        </div>
        <div className="step-line" />
        <div className={`step ${step >= 2 ? "active" : ""}`}>
          <span className="step-num">2</span> Upload Resumes
        </div>
        <div className="step-line" />
        <div className={`step ${step >= 3 ? "active" : ""}`}>
          <span className="step-num">3</span> Review & Shortlist
        </div>
      </div>

      {/* Main Content */}
      <main className="main-content">
        {step === 1 && (
          <SkillsInput onSubmit={handleSkillsSubmit} loading={loading} />
        )}

        {step === 2 && (
          <ResumeUpload
            onUpload={handleUpload}
            loading={loading}
            skills={skills}
            onBack={() => setStep(1)}
          />
        )}

        {step === 3 && (
          <>
            {/* Dashboard Toggle */}
            <div className="dashboard-toggle-bar">
              <button
                className={`toggle-btn ${showDashboard ? "active" : ""}`}
                onClick={() => setShowDashboard(true)}
              >
                Dashboard
              </button>
              <button
                className={`toggle-btn ${!showDashboard ? "active" : ""}`}
                onClick={() => setShowDashboard(false)}
              >
                Table View
              </button>
            </div>

            {showDashboard && (
              <Dashboard resumes={resumes} skills={skills} />
            )}

            <ResumeTable
              resumes={resumes}
              skills={skills}
              onShortlist={(candidate) => setSelectedCandidate(candidate)}
              onBulkShortlist={handleBulkShortlist}
              onBack={() => setStep(2)}
              onUploadMore={() => setStep(2)}
              onViewCandidate={(candidate) => setViewCandidate(candidate)}
              onRetryAI={handleRetryAI}
            />

            {selectedCandidate && (
              <ShortlistAction
                candidate={selectedCandidate}
                onSubmit={handleShortlist}
                onClose={() => setSelectedCandidate(null)}
                loading={loading}
              />
            )}

            {viewCandidate && (
              <CandidateDetail
                candidate={viewCandidate}
                skills={skills}
                onClose={() => setViewCandidate(null)}
              />
            )}
          </>
        )}
      </main>
    </div>
  );
}

export default App;