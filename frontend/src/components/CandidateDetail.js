import React from "react";

function CandidateDetail({ candidate, skills, onClose }) {
  if (!candidate) return null;

  const score = candidate.ats_score?.score || 0;
  const breakdown = candidate.ats_score?.breakdown || {};
  const ai = candidate.ai_analysis || {};
  const hasAI = ai && !ai.error && ai.ai_ats_score;

  const getScoreColor = (s) => {
    if (s >= 70) return "#22c55e";
    if (s >= 50) return "#f59e0b";
    if (s >= 30) return "#f97316";
    return "#ef4444";
  };

  const getRecommendationColor = (rec) => {
    if (!rec) return "#6b7280";
    const r = rec.toLowerCase();
    if (r.includes("strong hire")) return "#16a34a";
    if (r.includes("hire")) return "#22c55e";
    if (r.includes("maybe")) return "#f59e0b";
    return "#ef4444";
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal detail-modal" onClick={(e) => e.stopPropagation()}>
        <button className="modal-close" onClick={onClose}>✕</button>

        {/* Header */}
        <div className="detail-header">
          <div className="detail-avatar">
            {(candidate.name || "?")[0].toUpperCase()}
          </div>
          <div className="detail-info">
            <h2>{candidate.name || "Unknown"}</h2>
            <div className="detail-contacts">
              {candidate.email && <span>{candidate.email}</span>}
              {candidate.phone && <span>{candidate.phone}</span>}
            </div>
            {hasAI && (
              <div className="ai-badge-row">
                <span className="ai-badge">AI Analyzed</span>
                <span
                  className="recommendation-badge"
                  style={{ backgroundColor: getRecommendationColor(ai.recommendation) }}
                >
                  {ai.recommendation}
                </span>
                {ai.experience_level && (
                  <span className="level-badge">{ai.experience_level}</span>
                )}
              </div>
            )}
          </div>
          <div
            className="detail-score-ring"
            style={{ borderColor: getScoreColor(score) }}
          >
            <span className="detail-score-num">{score}</span>
            <span className="detail-score-label">ATS</span>
          </div>
        </div>

        {/* AI Summary */}
        {hasAI && ai.summary && (
          <div className="detail-section ai-summary-section">
            <h3>AI Assessment</h3>
            <p className="ai-summary-text">{ai.summary}</p>
            <div className="ai-scores-row">
              <div className="ai-score-item">
                <div className="ai-score-circle" style={{ borderColor: getScoreColor(ai.skill_match_score || 0) }}>
                  {ai.skill_match_score || 0}
                </div>
                <span>Skill Match</span>
              </div>
              <div className="ai-score-item">
                <div className="ai-score-circle" style={{ borderColor: getScoreColor(ai.experience_score || 0) }}>
                  {ai.experience_score || 0}
                </div>
                <span>Experience</span>
              </div>
              <div className="ai-score-item">
                <div className="ai-score-circle" style={{ borderColor: getScoreColor(ai.education_score || 0) }}>
                  {ai.education_score || 0}
                </div>
                <span>Education</span>
              </div>
              <div className="ai-score-item">
                <div className="ai-score-circle" style={{ borderColor: getScoreColor(ai.fit_percentage || 0) }}>
                  {ai.fit_percentage || 0}%
                </div>
                <span>Fit</span>
              </div>
            </div>
          </div>
        )}

        {/* AI Strengths & Weaknesses */}
        {hasAI && (
          <div className="detail-section">
            <div className="detail-skills-grid">
              <div>
                <h3 className="strengths-header">Strengths</h3>
                <ul className="ai-list strengths-list">
                  {(ai.strengths || []).map((s, i) => (
                    <li key={i}>{s}</li>
                  ))}
                  {(ai.strengths || []).length === 0 && <li className="no-data">None identified</li>}
                </ul>
              </div>
              <div>
                <h3 className="weaknesses-header">Areas for Improvement</h3>
                <ul className="ai-list weaknesses-list">
                  {(ai.weaknesses || []).map((w, i) => (
                    <li key={i}>{w}</li>
                  ))}
                  {(ai.weaknesses || []).length === 0 && <li className="no-data">None identified</li>}
                </ul>
              </div>
            </div>
          </div>
        )}

        {/* Score Breakdown */}
        <div className="detail-section">
          <h3>Score Breakdown</h3>
          <div className="breakdown-bars">
            {[
              { label: "Skill Match", value: breakdown.skill_match || 0, max: 70, color: "#FF6B6B" },
              { label: "Experience", value: breakdown.experience || 0, max: 15, color: "#FF8E8E" },
              { label: "Education", value: breakdown.education || 0, max: 10, color: "#FFB4B4" },
              { label: "Contact Info", value: breakdown.contact_info || 0, max: 5, color: "#FFCECE" },
            ].map((item) => (
              <div className="breakdown-item" key={item.label}>
                <div className="breakdown-label">
                  <span>{item.label}</span>
                  <span>{item.value}/{item.max}</span>
                </div>
                <div className="breakdown-track">
                  <div
                    className="breakdown-fill"
                    style={{
                      width: `${(item.value / item.max) * 100}%`,
                      backgroundColor: item.color,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Skills */}
        <div className="detail-section">
          <h3>Skills Analysis</h3>
          <div className="detail-skills-grid">
            <div>
              <h4 className="detail-skills-header matched">
                ✓ Matched Skills ({(candidate.ats_score?.matched_skills || []).length})
              </h4>
              <div className="detail-chips">
                {(candidate.ats_score?.matched_skills || []).map((s, i) => (
                  <span key={i} className="chip chip-match">{s}</span>
                ))}
                {(candidate.ats_score?.matched_skills || []).length === 0 && (
                  <span className="no-data">None found</span>
                )}
              </div>
            </div>
            <div>
              <h4 className="detail-skills-header missing">
                ✗ Missing Skills ({(candidate.ats_score?.missing_skills || []).length})
              </h4>
              <div className="detail-chips">
                {(candidate.ats_score?.missing_skills || []).map((s, i) => (
                  <span key={i} className="chip chip-miss">{s}</span>
                ))}
                {(candidate.ats_score?.missing_skills || []).length === 0 && (
                  <span className="no-data">All skills matched!</span>
                )}
              </div>
            </div>
          </div>

          {/* Additional Skills from AI */}
          {hasAI && (ai.additional_skills || []).length > 0 && (
            <div style={{ marginTop: "12px" }}>
              <h4 className="detail-skills-header additional">
                ✦ Additional Skills Found ({ai.additional_skills.length})
              </h4>
              <div className="detail-chips">
                {ai.additional_skills.map((s, i) => (
                  <span key={i} className="chip chip-extra">{s}</span>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Experience & Education */}
        <div className="detail-two-col">
          <div className="detail-section">
            <h3>Experience</h3>
            <p>{hasAI && ai.experience_years ? `${ai.experience_years} (${ai.experience_level})` : (candidate.experience || "Not specified")}</p>
          </div>
          <div className="detail-section">
            <h3>Education</h3>
            <p>{candidate.education || "Not specified"}</p>
          </div>
        </div>

        {/* File Info */}
        <div className="detail-footer">
          <span className="detail-file">{candidate.filename}</span>
          {candidate.shortlisted && (
            <span className="shortlisted-badge">Shortlisted</span>
          )}
        </div>
      </div>
    </div>
  );
}

export default CandidateDetail;
