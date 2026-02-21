import React from "react";

function Dashboard({ resumes, skills }) {
  const validResumes = resumes.filter((r) => !r.error);
  const total = validResumes.length;

  if (total === 0) return null;

  // Stats
  const scores = validResumes.map((r) => r.ats_score?.score || 0);
  const avgScore = (scores.reduce((a, b) => a + b, 0) / total).toFixed(1);
  const maxScore = Math.max(...scores);
  const minScore = Math.min(...scores);
  const shortlisted = validResumes.filter((r) => r.shortlisted).length;
  const excellent = scores.filter((s) => s >= 70).length;
  const good = scores.filter((s) => s >= 50 && s < 70).length;
  const average = scores.filter((s) => s >= 30 && s < 50).length;
  const poor = scores.filter((s) => s < 30).length;

  // Skill gap analysis
  const skillCounts = {};
  skills.forEach((skill) => {
    skillCounts[skill] = validResumes.filter((r) =>
      (r.ats_score?.matched_skills || [])
        .map((s) => s.toLowerCase())
        .includes(skill.toLowerCase())
    ).length;
  });

  const sortedSkills = Object.entries(skillCounts).sort((a, b) => b[1] - a[1]);

  // Score distribution for bar chart
  const distribution = [
    { label: "90-100", count: scores.filter((s) => s >= 90).length, color: "#22c55e" },
    { label: "70-89", count: scores.filter((s) => s >= 70 && s < 90).length, color: "#4ade80" },
    { label: "50-69", count: scores.filter((s) => s >= 50 && s < 70).length, color: "#f59e0b" },
    { label: "30-49", count: scores.filter((s) => s >= 30 && s < 50).length, color: "#f97316" },
    { label: "0-29", count: scores.filter((s) => s < 30).length, color: "#ef4444" },
  ];
  const maxDistCount = Math.max(...distribution.map((d) => d.count), 1);

  return (
    <div className="dashboard">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
        <div>
          <h2>Analytics Dashboard</h2>
          <p className="subtitle">Overview of {total} screened candidates</p>
        </div>
      </div>

      {/* Stats Cards — with top accent bars */}
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-value">{total}</div>
          <div className="stat-label">Total Resumes</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{avgScore}</div>
          <div className="stat-label">Average Score</div>
        </div>
        <div className="stat-card stat-card-success">
          <div className="stat-value">{excellent}</div>
          <div className="stat-label">Excellent (70+)</div>
        </div>
        <div className="stat-card stat-card-primary">
          <div className="stat-value">{shortlisted}</div>
          <div className="stat-label">Shortlisted</div>
        </div>
      </div>

      <div className="dashboard-grid">
        {/* Score Distribution */}
        <div className="dashboard-panel">
          <h3>Score Distribution</h3>
          <div className="bar-chart">
            {distribution.map((d) => (
              <div className="bar-row" key={d.label}>
                <span className="bar-label">{d.label}</span>
                <div className="bar-track">
                  <div
                    className="bar-fill"
                    style={{
                      width: `${(d.count / maxDistCount) * 100}%`,
                      backgroundColor: d.color,
                    }}
                  />
                </div>
                <span className="bar-count">{d.count}</span>
              </div>
            ))}
          </div>
          <div className="score-range-legend">
            <span>Min: <strong>{minScore}</strong></span>
            <span>Max: <strong>{maxScore}</strong></span>
          </div>
        </div>

        {/* Skill Gap Analysis */}
        <div className="dashboard-panel">
          <h3>Skill Availability</h3>
          <div className="skill-gap-list">
            {sortedSkills.map(([skill, count]) => (
              <div className="skill-gap-row" key={skill}>
                <span className="skill-gap-name">{skill}</span>
                <div className="skill-gap-track">
                  <div
                    className="skill-gap-fill"
                    style={{
                      width: `${(count / total) * 100}%`,
                      backgroundColor:
                        count / total >= 0.7
                          ? "#22c55e"
                          : count / total >= 0.4
                          ? "#f59e0b"
                          : "#ef4444",
                    }}
                  />
                </div>
                <span className="skill-gap-count">
                  {count}/{total} ({Math.round((count / total) * 100)}%)
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Quality Summary */}
      <div className="quality-summary">
        <div className="quality-item quality-excellent">
          <span className="quality-dot" />
          Excellent ({excellent})
        </div>
        <div className="quality-item quality-good">
          <span className="quality-dot" />
          Good ({good})
        </div>
        <div className="quality-item quality-average">
          <span className="quality-dot" />
          Average ({average})
        </div>
        <div className="quality-item quality-poor">
          <span className="quality-dot" />
          Poor ({poor})
        </div>
      </div>
    </div>
  );
}

export default Dashboard;
