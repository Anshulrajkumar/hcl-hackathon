import React, { useState } from "react";

function SkillsInput({ onSubmit, loading }) {
  const [input, setInput] = useState("");
  const [skills, setSkills] = useState([]);

  const addSkill = () => {
    const trimmed = input.trim();
    if (trimmed && !skills.includes(trimmed)) {
      setSkills([...skills, trimmed]);
      setInput("");
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      addSkill();
    }
  };

  const removeSkill = (index) => {
    setSkills(skills.filter((_, i) => i !== index));
  };

  const handleSubmit = () => {
    if (skills.length > 0) {
      onSubmit(skills);
    }
  };

  // Quick-add presets
  const presets = {
    "Frontend Dev": ["React", "JavaScript", "TypeScript", "CSS", "HTML", "Redux"],
    "Backend Dev": ["Python", "Node.js", "SQL", "REST API", "Docker", "AWS"],
    "Data Science": ["Python", "Machine Learning", "Pandas", "TensorFlow", "SQL", "NLP"],
    "Full Stack": ["React", "Node.js", "Python", "SQL", "Docker", "Git", "AWS"],
  };

  const applyPreset = (presetSkills) => {
    const merged = [...new Set([...skills, ...presetSkills])];
    setSkills(merged);
  };

  return (
    <div className="card skills-card">
      <h2 style={{ textAlign: 'center' }}>Define Required Skills</h2>
      <p className="subtitle" style={{ textAlign: 'center' }}>Add the skills you're looking for in candidates to start screening</p>

      {/* Preset buttons */}
      <div className="presets">
        <span className="preset-label">Quick Add:</span>
        {Object.entries(presets).map(([name, presetSkills]) => (
          <button
            key={name}
            className="preset-btn"
            onClick={() => applyPreset(presetSkills)}
          >
            {name}
          </button>
        ))}
      </div>

      {/* Input */}
      <div className="skill-input-row">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Type a skill and press Enter..."
          className="skill-input"
        />
        <button onClick={addSkill} className="btn-add">+ Add</button>
      </div>

      {/* Skills Tags */}
      {skills.length > 0 && (
        <div className="skills-tags">
          {skills.map((skill, index) => (
            <span key={index} className="skill-tag">
              {skill}
              <button onClick={() => removeSkill(index)} className="tag-remove">×</button>
            </span>
          ))}
        </div>
      )}

      {skills.length === 0 && (
        <p style={{ textAlign: 'center', color: 'var(--text-muted)', fontSize: 13, padding: '16px 0' }}>
          Use the quick-add presets above or type skills manually
        </p>
      )}

      {skills.length > 0 && (
        <button onClick={handleSubmit} disabled={loading} className="btn-primary">
          {loading ? "Saving..." : `Continue with ${skills.length} skills →`}
        </button>
      )}
    </div>
  );
}

export default SkillsInput;