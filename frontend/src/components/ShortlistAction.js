import React, { useState } from "react";

function ShortlistAction({ candidate, onSubmit, onClose, loading }) {
  const [formData, setFormData] = useState({
    interview_date: "",
    interview_time: "10:00",
    duration_minutes: 30,
    interviewer_name: "HR Team",
    meeting_link: "",
    send_email: true,
  });

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit({
      file_id: candidate.file_id,
      ...formData,
    });
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <button className="modal-close" onClick={onClose}>✕</button>

        <h2>Shortlist Candidate</h2>
        <div className="candidate-info">
          <h3>{candidate.name}</h3>
          <p>{candidate.email || "No email found"}</p>
          <span
            className="score-badge"
            style={{
              backgroundColor:
                candidate.ats_score?.score >= 70 ? "#22c55e" : "#f59e0b",
            }}
          >
            ATS: {candidate.ats_score?.score}
          </span>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="form-grid">
            <div className="form-group">
              <label>Interview Date *</label>
              <input
                type="date"
                name="interview_date"
                value={formData.interview_date}
                onChange={handleChange}
                required
              />
            </div>
            <div className="form-group">
              <label>Interview Time *</label>
              <input
                type="time"
                name="interview_time"
                value={formData.interview_time}
                onChange={handleChange}
                required
              />
            </div>
            <div className="form-group">
              <label>Duration (minutes)</label>
              <select
                name="duration_minutes"
                value={formData.duration_minutes}
                onChange={handleChange}
              >
                <option value={15}>15 min</option>
                <option value={30}>30 min</option>
                <option value={45}>45 min</option>
                <option value={60}>60 min</option>
              </select>
            </div>
            <div className="form-group">
              <label>Interviewer Name</label>
              <input
                type="text"
                name="interviewer_name"
                value={formData.interviewer_name}
                onChange={handleChange}
              />
            </div>
          </div>

          <div className="form-group">
            <label>Meeting Link (Zoom/Meet/Teams)</label>
            <input
              type="url"
              name="meeting_link"
              value={formData.meeting_link}
              onChange={handleChange}
              placeholder="https://meet.google.com/..."
            />
          </div>

          <div className="form-group checkbox-group">
            <label>
              <input
                type="checkbox"
                name="send_email"
                checked={formData.send_email}
                onChange={handleChange}
              />
              Send shortlist email to candidate ({candidate.email || "no email found"})
            </label>
          </div>

          <div className="modal-actions">
            <button type="button" onClick={onClose} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={loading} className="btn-primary">
              {loading
                ? "Processing..."
                : "Confirm Shortlist & Send Invite"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default ShortlistAction;