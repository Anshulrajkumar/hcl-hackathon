import React, { useState, useRef } from "react";

function ResumeUpload({ onUpload, loading, skills, onBack }) {
  const [files, setFiles] = useState([]);
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef(null);

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    const droppedFiles = Array.from(e.dataTransfer.files).filter(
      (f) => f.type === "application/pdf"
    );
    setFiles((prev) => [...prev, ...droppedFiles]);
  };

  const handleFileSelect = (e) => {
    const selected = Array.from(e.target.files);
    setFiles((prev) => [...prev, ...selected]);
  };

  const removeFile = (index) => {
    setFiles(files.filter((_, i) => i !== index));
  };

  const handleUpload = () => {
    if (files.length > 0) {
      onUpload(files);
    }
  };

  return (
    <div className="card upload-card">
      <button onClick={onBack} className="btn-back">← Back to Skills</button>
      <h2>Upload Resumes</h2>
      <p className="subtitle">
        Upload PDF resumes to screen against:
        <span className="skill-list-inline">
          {skills.map((s, i) => (
            <span key={i} className="skill-mini">{s}</span>
          ))}
        </span>
      </p>

      <div style={{ display: 'flex', gap: 24, alignItems: 'start', flexWrap: 'wrap' }}>
        {/* Drag & Drop Zone — styled like ref image 1 */}
        <div
          className={`dropzone ${dragActive ? "dropzone-active" : ""}`}
          onDragEnter={handleDrag}
          onDragLeave={handleDrag}
          onDragOver={handleDrag}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current.click()}
          style={{ flex: '1 1 320px' }}
        >
          <div className="dropzone-content">
            <svg width="64" height="64" viewBox="0 0 64 64" fill="none" style={{ margin: '0 auto 16px', display: 'block', opacity: .7 }}>
              <circle cx="32" cy="32" r="30" stroke="#FF6B6B" strokeWidth="2" strokeDasharray="6 4" fill="none"/>
              <path d="M32 44V24M32 24l-7 7M32 24l7 7" stroke="#FF6B6B" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
              <path d="M20 38c-3 0-6-2-6-5s3-5 6-5c.5-4 4-8 8.5-8 3.5 0 6.5 2 7.5 5 1-0.5 2-.8 3-.8 3.5 0 6.5 3 6.5 6.5S42.5 37 39 37" stroke="#FF6B6B" strokeWidth="2" strokeLinecap="round" fill="none"/>
            </svg>
            <p style={{ fontWeight: 600, fontSize: 16, marginBottom: 4 }}>Drag & Drop your files here</p>
            <p className="dropzone-sub">or</p>
            <p style={{ color: 'var(--primary)', fontWeight: 600, fontSize: 14, marginTop: 4 }}>Browse to upload files.</p>
            <p className="dropzone-sub" style={{ marginTop: 12, fontSize: 11 }}>Only PDF formats with max file size of 16 MB</p>
          </div>
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept=".pdf"
            onChange={handleFileSelect}
            style={{ display: "none" }}
          />
        </div>

        {/* File List — styled like ref image 1 with status */}
        {files.length > 0 && (
          <div className="file-list" style={{ flex: '1 1 300px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <div style={{ display: 'flex', gap: 12, fontSize: 13, fontWeight: 600 }}>
                <span style={{ color: 'var(--text-secondary)' }}>File Name</span>
              </div>
              <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-secondary)' }}>Status</span>
            </div>
            {files.map((file, index) => (
              <div key={index} className="file-item">
                <span style={{ flex: 1 }}>{file.name}</span>
                <span style={{ color: 'var(--success)', fontSize: 12, fontWeight: 600 }}>Ready</span>
                <button onClick={() => removeFile(index)} className="btn-remove">
                  ✕
                </button>
              </div>
            ))}
            <button onClick={handleUpload} disabled={loading} className="btn-primary">
              {loading ? "Processing..." : `Screen ${files.length} Resume(s)`}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default ResumeUpload;