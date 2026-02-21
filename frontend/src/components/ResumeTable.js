import React, { useState, useMemo } from "react";

function ResumeTable({
  resumes,
  skills,
  onShortlist,
  onBulkShortlist,
  onBack,
  onUploadMore,
  onViewCandidate,
  onRetryAI,
}) {
  const [search, setSearch] = useState("");
  const [scoreFilter, setScoreFilter] = useState("all");
  const [sortBy, setSortBy] = useState("score");
  const [sortDir, setSortDir] = useState("desc");
  const [selected, setSelected] = useState(new Set());

  const getScoreColor = (score) => {
    if (score >= 70) return "#22c55e";
    if (score >= 50) return "#f59e0b";
    if (score >= 30) return "#f97316";
    return "#ef4444";
  };

  const getScoreLabel = (score) => {
    if (score >= 70) return "Excellent";
    if (score >= 50) return "Good";
    if (score >= 30) return "Average";
    return "Poor";
  };

  // Filter & Sort
  const filteredResumes = useMemo(() => {
    let result = resumes.filter((r) => !r.error);

    // Search
    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter(
        (r) =>
          (r.name || "").toLowerCase().includes(q) ||
          (r.email || "").toLowerCase().includes(q) ||
          (r.filename || "").toLowerCase().includes(q)
      );
    }

    // Score filter
    if (scoreFilter === "excellent") result = result.filter((r) => (r.ats_score?.score || 0) >= 70);
    else if (scoreFilter === "good") result = result.filter((r) => { const s = r.ats_score?.score || 0; return s >= 50 && s < 70; });
    else if (scoreFilter === "average") result = result.filter((r) => { const s = r.ats_score?.score || 0; return s >= 30 && s < 50; });
    else if (scoreFilter === "poor") result = result.filter((r) => (r.ats_score?.score || 0) < 30);
    else if (scoreFilter === "shortlisted") result = result.filter((r) => r.shortlisted);

    // Sort
    result.sort((a, b) => {
      let valA, valB;
      if (sortBy === "score") {
        valA = a.ats_score?.score || 0;
        valB = b.ats_score?.score || 0;
      } else if (sortBy === "name") {
        valA = (a.name || "").toLowerCase();
        valB = (b.name || "").toLowerCase();
      } else if (sortBy === "skills") {
        valA = (a.ats_score?.matched_skills || []).length;
        valB = (b.ats_score?.matched_skills || []).length;
      }
      if (valA < valB) return sortDir === "asc" ? -1 : 1;
      if (valA > valB) return sortDir === "asc" ? 1 : -1;
      return 0;
    });

    return result;
  }, [resumes, search, scoreFilter, sortBy, sortDir]);

  const errorResumes = resumes.filter((r) => r.error);

  // Bulk selection
  const toggleSelect = (fileId) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(fileId)) next.delete(fileId);
      else next.add(fileId);
      return next;
    });
  };

  const toggleSelectAll = () => {
    const selectable = filteredResumes.filter((r) => !r.shortlisted);
    if (selected.size === selectable.length) {
      setSelected(new Set());
    } else {
      setSelected(new Set(selectable.map((r) => r.file_id)));
    }
  };

  const handleBulkShortlist = () => {
    const candidates = filteredResumes.filter((r) => selected.has(r.file_id));
    if (candidates.length > 0 && onBulkShortlist) {
      onBulkShortlist(candidates);
      setSelected(new Set());
    }
  };

  // Export CSV
  const exportCSV = () => {
    const headers = ["Rank", "Name", "Email", "Phone", "Matched Skills", "Missing Skills", "Experience", "ATS Score", "AI Recommendation", "AI Fit %", "AI Strengths", "AI Weaknesses", "AI Summary", "Status"];
    const rows = filteredResumes.map((r, i) => [
      i + 1,
      r.name || "N/A",
      r.email || "",
      r.phone || "",
      (r.ats_score?.matched_skills || []).join("; "),
      (r.ats_score?.missing_skills || []).join("; "),
      r.experience || "",
      r.ats_score?.score || 0,
      r.ai_analysis?.recommendation || "N/A",
      r.ai_analysis?.fit_percentage || "",
      (r.ai_analysis?.strengths || []).join("; "),
      (r.ai_analysis?.weaknesses || []).join("; "),
      r.ai_analysis?.summary || "",
      r.shortlisted ? "Shortlisted" : "Pending",
    ]);

    const csv = [headers, ...rows].map((row) =>
      row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(",")
    ).join("\n");

    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `resume_screening_results.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSort = (field) => {
    if (sortBy === field) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortBy(field);
      setSortDir("desc");
    }
  };

  const SortIcon = ({ field }) => {
    if (sortBy !== field) return <span className="sort-icon">↕</span>;
    return <span className="sort-icon active">{sortDir === "asc" ? "↑" : "↓"}</span>;
  };

  return (
    <div className="card table-card">
      <div className="table-header">
        <div>
          <button onClick={onBack} className="btn-back">← Back</button>
          <h2>Resume Screening Results</h2>
          <p className="subtitle">
            Showing {filteredResumes.length} of {resumes.filter((r) => !r.error).length} candidates
          </p>
        </div>
        <div className="table-actions">
          {onRetryAI && (
            <button onClick={onRetryAI} className="btn-secondary btn-ai-retry">
              Re-analyze
            </button>
          )}
          <button onClick={onUploadMore} className="btn-secondary">
            + Upload More
          </button>
          <button onClick={exportCSV} className="btn-secondary btn-export">
            Export CSV
          </button>
        </div>
      </div>

      {/* Search & Filter Bar */}
      <div className="filter-bar">
        <div className="search-box">
          <span className="search-icon" style={{ fontSize: 14, color: 'var(--text-muted)' }}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
          </span>
          <input
            type="text"
            placeholder="Search by name, email, or filename..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="search-input"
          />
          {search && (
            <button className="search-clear" onClick={() => setSearch("")}>✕</button>
          )}
        </div>
        <div className="filter-group">
          <select
            value={scoreFilter}
            onChange={(e) => setScoreFilter(e.target.value)}
            className="filter-select"
          >
            <option value="all">All Scores</option>
            <option value="excellent">Excellent (70+)</option>
            <option value="good">Good (50-69)</option>
            <option value="average">Average (30-49)</option>
            <option value="poor">Poor (&lt;30)</option>
            <option value="shortlisted">Shortlisted</option>
          </select>
        </div>
      </div>

      {/* Bulk Actions */}
      {selected.size > 0 && (
        <div className="bulk-bar">
          <span>{selected.size} candidate(s) selected</span>
          <button onClick={handleBulkShortlist} className="btn-bulk-shortlist">
            Bulk Shortlist ({selected.size})
          </button>
          <button onClick={() => setSelected(new Set())} className="btn-secondary btn-sm">
            Clear
          </button>
        </div>
      )}

      <div className="table-container">
        <table className="resume-table">
          <thead>
            <tr>
              <th>
                <input
                  type="checkbox"
                  onChange={toggleSelectAll}
                  checked={
                    filteredResumes.filter((r) => !r.shortlisted).length > 0 &&
                    selected.size === filteredResumes.filter((r) => !r.shortlisted).length
                  }
                />
              </th>
              <th>#</th>
              <th className="sortable" onClick={() => handleSort("name")}>
                Candidate <SortIcon field="name" />
              </th>
              <th>Email</th>
              <th>Phone</th>
              <th className="sortable" onClick={() => handleSort("skills")}>
                Skills Found <SortIcon field="skills" />
              </th>
              <th>Missing Skills</th>
              <th>Experience</th>
              <th className="sortable" onClick={() => handleSort("score")}>
                ATS Score <SortIcon field="score" />
              </th>
              <th>AI Verdict</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {filteredResumes.map((resume, index) => {
              const score = resume.ats_score?.score || 0;

              return (
                <tr
                  key={resume.file_id || index}
                  className={`${resume.shortlisted ? "shortlisted-row" : ""} ${
                    selected.has(resume.file_id) ? "selected-row" : ""
                  }`}
                >
                  <td>
                    {!resume.shortlisted && (
                      <input
                        type="checkbox"
                        checked={selected.has(resume.file_id)}
                        onChange={() => toggleSelect(resume.file_id)}
                      />
                    )}
                  </td>
                  <td>{index + 1}</td>
                  <td
                    className="name-cell clickable"
                    onClick={() => onViewCandidate && onViewCandidate(resume)}
                  >
                    <strong>{resume.name || "N/A"}</strong>
                    <br />
                    <small className="filename">{resume.filename}</small>
                  </td>
                  <td>{resume.email || "—"}</td>
                  <td>{resume.phone || "—"}</td>
                  <td>
                    <div className="skill-chips">
                      {(resume.ats_score?.matched_skills || []).map((s, i) => (
                        <span key={i} className="chip chip-match">• {s}</span>
                      ))}
                    </div>
                  </td>
                  <td>
                    <div className="skill-chips">
                      {(resume.ats_score?.missing_skills || []).map((s, i) => (
                        <span key={i} className="chip chip-miss">• {s}</span>
                      ))}
                    </div>
                  </td>
                  <td>{resume.experience || "—"}</td>
                  <td>
                    <div className="score-cell">
                      <div
                        className="score-badge"
                        style={{ backgroundColor: getScoreColor(score) }}
                      >
                        {score}
                      </div>
                      <small className="score-label">
                        {getScoreLabel(score)}
                      </small>
                      <div className="score-breakdown">
                        <div>Skills: {resume.ats_score?.breakdown?.skill_match}/70</div>
                        <div>Exp: {resume.ats_score?.breakdown?.experience}/15</div>
                        <div>Edu: {resume.ats_score?.breakdown?.education}/10</div>
                        <div>Contact: {resume.ats_score?.breakdown?.contact_info}/5</div>
                      </div>
                    </div>
                  </td>
                  <td>
                    {resume.ai_analysis && !resume.ai_analysis.error ? (
                      <div className="ai-verdict-cell">
                        <span
                          className={`verdict-badge verdict-${(resume.ai_analysis.recommendation || "").toLowerCase().replace(/\s/g, "-")}`}
                        >
                          {resume.ai_analysis.recommendation}
                        </span>
                        <small className="fit-text">{resume.ai_analysis.fit_percentage || 0}% fit</small>
                      </div>
                    ) : (
                      <span className="no-ai">—</span>
                    )}
                  </td>
                  <td>
                    {resume.shortlisted ? (
                      <span className="shortlisted-badge">Shortlisted</span>
                    ) : (
                      <button
                        onClick={() => onShortlist(resume)}
                        className="btn-shortlist"
                      >
                        Shortlist
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
            {filteredResumes.length === 0 && (
              <tr>
                <td colSpan="11" className="empty-state">
                  No candidates match your filters.
                </td>
              </tr>
            )}
            {errorResumes.map((r, i) => (
              <tr key={`err-${i}`} className="error-row">
                <td></td>
                <td>—</td>
                <td colSpan="8">{r.filename}: {r.error}</td>
                <td></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default ResumeTable;