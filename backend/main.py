from fastapi import FastAPI, UploadFile, File, Form, HTTPException, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from typing import List, Optional
from datetime import datetime
import os
import json
import uuid
import threading

import resend
from resume_parser import extract_text_from_pdf, parse_resume
from ats_scorer import calculate_ats_score, rank_resumes
from calendar_invite import create_calendar_invite, send_shortlist_email
from gemini_analyzer import analyze_resume_with_ai
from dotenv import load_dotenv

load_dotenv()

# Configure Resend for email
resend.api_key = os.getenv("RESEND_API_KEY", "")
SENDER_EMAIL = os.getenv("SENDER_EMAIL", "onboarding@resend.dev")

app = FastAPI(title="Resume Screening AI", version="1.0.0")

# CORS for React frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:3001", "http://localhost:3002", "http://localhost:3003", "http://localhost:3004"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# In-memory storage (use a DB in production)
resumes_store: dict = {}  # session_id -> list of resume data
skills_store: dict = {}   # session_id -> list of skills

UPLOAD_DIR = "uploads"
os.makedirs(UPLOAD_DIR, exist_ok=True)


# ─────────────────────────────────────────────
# 1. Set Required Skills
# ─────────────────────────────────────────────
@app.post("/api/skills")
async def set_skills(skills: List[str] = Form(...), session_id: str = Form(default=None)):
    """HR sets the required skills for the job position."""
    if not session_id:
        session_id = str(uuid.uuid4())

    skills_store[session_id] = [s.strip() for s in skills if s.strip()]
    resumes_store.setdefault(session_id, [])

    return {
        "session_id": session_id,
        "skills": skills_store[session_id],
        "message": f"Successfully set {len(skills_store[session_id])} required skills."
    }


@app.post("/api/skills/json")
async def set_skills_json(payload: dict):
    """HR sets skills via JSON body (easier for React)."""
    session_id = payload.get("session_id") or str(uuid.uuid4())
    skills = payload.get("skills", [])
    skills_store[session_id] = [s.strip() for s in skills if s.strip()]
    resumes_store.setdefault(session_id, [])

    return {
        "session_id": session_id,
        "skills": skills_store[session_id],
        "message": f"Set {len(skills_store[session_id])} required skills."
    }


# ─────────────────────────────────────────────
# 2. Upload & Parse Resumes
# ─────────────────────────────────────────────
@app.post("/api/upload")
async def upload_resumes(
    files: List[UploadFile] = File(...),
    session_id: str = Form(...)
):
    """Upload PDF resumes, parse them, and compute ATS scores."""
    if session_id not in skills_store or not skills_store[session_id]:
        raise HTTPException(status_code=400, detail="Please set required skills first.")

    required_skills = skills_store[session_id]
    results = []

    for file in files:
        if not file.filename.lower().endswith(".pdf"):
            results.append({"filename": file.filename, "error": "Only PDF files are supported."})
            continue

        # Save file
        file_id = str(uuid.uuid4())[:8]
        filepath = os.path.join(UPLOAD_DIR, f"{file_id}_{file.filename}")
        with open(filepath, "wb") as f:
            content = await file.read()
            f.write(content)

        try:
            # Extract text and parse
            text = extract_text_from_pdf(filepath)
            resume_data = parse_resume(text)
            resume_data["filename"] = file.filename
            resume_data["file_id"] = file_id
            resume_data["filepath"] = filepath
            resume_data["resume_text"] = text[:2000]  # Store truncated text for reference

            # Calculate basic ATS score
            ats_result = calculate_ats_score(resume_data, required_skills)
            resume_data["ats_score"] = ats_result
            resume_data["ai_analysis"] = None  # Will be filled by background task

            results.append(resume_data)

        except Exception as e:
            results.append({"filename": file.filename, "error": str(e)})

    # Store and rank
    resumes_store[session_id] = rank_resumes(
        resumes_store.get(session_id, []) + results
    )

    return {
        "session_id": session_id,
        "uploaded_count": len(results),
        "resumes": resumes_store[session_id]
    }


# ─────────────────────────────────────────────
# 2b. Run AI Analysis (background-safe)
# ─────────────────────────────────────────────
def run_ai_analysis_background(session_id: str, force: bool = False):
    """Run Gemini AI analysis on all resumes that don't have it yet."""
    resumes = resumes_store.get(session_id, [])
    required_skills = skills_store.get(session_id, [])

    for resume in resumes:
        if not force and resume.get("ai_analysis") is not None:
            continue  # Already analyzed (skip unless forced)
        if resume.get("error"):
            continue
        # If force, also retry errored analyses
        if not force and resume.get("ai_analysis") and not resume["ai_analysis"].get("error"):
            continue

        text = resume.get("resume_text", "")
        if not text:
            # Try to re-read from file
            filepath = resume.get("filepath", "")
            if filepath and os.path.exists(filepath):
                try:
                    text = extract_text_from_pdf(filepath)
                except:
                    pass

        if text and required_skills:
            try:
                ai_result = analyze_resume_with_ai(text, required_skills, resume)
                resume["ai_analysis"] = ai_result
                if ai_result.get("ai_ats_score") and not ai_result.get("error"):
                    resume["ats_score"]["score"] = ai_result["ai_ats_score"]
                    resume["ats_score"]["matched_skills"] = ai_result.get("matched_skills", resume["ats_score"].get("matched_skills", []))
                    resume["ats_score"]["missing_skills"] = ai_result.get("missing_skills", resume["ats_score"].get("missing_skills", []))
            except Exception as e:
                resume["ai_analysis"] = {"error": str(e), "summary": "AI analysis failed"}
        else:
            resume["ai_analysis"] = {"error": "No text or skills", "summary": "Cannot analyze"}

    # Re-rank after AI scores
    resumes_store[session_id] = rank_resumes(resumes)


@app.post("/api/analyze/{session_id}")
async def trigger_ai_analysis(session_id: str, background_tasks: BackgroundTasks):
    """Trigger AI analysis for all resumes in the session."""
    if session_id not in resumes_store:
        raise HTTPException(status_code=404, detail="Session not found.")

    # Run in background thread to not block
    background_tasks.add_task(run_ai_analysis_background, session_id, True)

    return {
        "message": "AI analysis started in background",
        "session_id": session_id
    }


# ─────────────────────────────────────────────
# 3. Get All Parsed Resumes (Table Data)
# ─────────────────────────────────────────────
@app.get("/api/resumes/{session_id}")
async def get_resumes(session_id: str):
    """Get all parsed resumes with ATS scores for display in table."""
    if session_id not in resumes_store:
        raise HTTPException(status_code=404, detail="Session not found.")

    return {
        "session_id": session_id,
        "required_skills": skills_store.get(session_id, []),
        "resumes": resumes_store[session_id],
        "total": len(resumes_store[session_id])
    }


# ─────────────────────────────────────────────
# 4. Shortlist & Send Calendar Invite
# ─────────────────────────────────────────────
@app.post("/api/shortlist")
async def shortlist_candidate(payload: dict):
    """Shortlist a candidate, send email via Resend, and generate calendar invite."""
    session_id = payload.get("session_id")
    file_id = payload.get("file_id")
    interview_date = payload.get("interview_date")  # ISO format
    interview_time = payload.get("interview_time")   # HH:MM format
    duration = int(payload.get("duration_minutes", 30))
    meeting_link = payload.get("meeting_link", "")
    interviewer_name = payload.get("interviewer_name", "HR Team")
    send_email = payload.get("send_email", True)  # Default to True now

    if not all([session_id, file_id, interview_date, interview_time]):
        raise HTTPException(status_code=400, detail="Missing required fields.")

    # Find the candidate
    resumes = resumes_store.get(session_id, [])
    candidate = None
    for r in resumes:
        if r.get("file_id") == file_id:
            candidate = r
            break

    if not candidate:
        raise HTTPException(status_code=404, detail="Candidate not found.")

    # Parse datetime
    interview_dt = datetime.fromisoformat(f"{interview_date}T{interview_time}:00")

    # Create calendar invite
    ics_path = create_calendar_invite(
        candidate_name=candidate.get("name", "Candidate"),
        candidate_email=candidate.get("email", ""),
        interview_datetime=interview_dt,
        duration_minutes=duration,
        interviewer_name=interviewer_name,
        meeting_link=meeting_link,
    )

    # Mark as shortlisted
    candidate["shortlisted"] = True
    candidate["interview_datetime"] = interview_dt.isoformat()

    response = {
        "message": f"✅ {candidate.get('name')} has been shortlisted!",
        "candidate": candidate.get("name"),
        "email": candidate.get("email"),
        "interview": interview_dt.isoformat(),
        "ics_file": ics_path,
    }

    # Send email via Resend
    candidate_email = candidate.get("email", "")
    candidate_name = candidate.get("name", "Candidate")
    ats_score = candidate.get("ats_score", {}).get("score", "N/A")
    ai_rec = ""
    if candidate.get("ai_analysis") and not candidate["ai_analysis"].get("error"):
        ai_rec = candidate["ai_analysis"].get("recommendation", "")
        ai_summary = candidate["ai_analysis"].get("summary", "")
    else:
        ai_rec = ""
        ai_summary = ""

    meeting_info = f'<p><strong>Meeting Link:</strong> <a href="{meeting_link}">{meeting_link}</a></p>' if meeting_link else ""

    email_html = f"""
    <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #ffffff;">
      <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px; border-radius: 12px 12px 0 0;">
        <h1 style="color: white; margin: 0; font-size: 24px;">🎉 Congratulations, {candidate_name}!</h1>
        <p style="color: #e8e0ff; margin: 8px 0 0 0;">You've been shortlisted for an interview</p>
      </div>
      <div style="padding: 30px; border: 1px solid #e5e7eb; border-top: none; border-radius: 0 0 12px 12px;">
        <p style="color: #374151; font-size: 16px; line-height: 1.6;">
          We are pleased to inform you that after reviewing your resume, you have been <strong>shortlisted</strong> for the next round.
        </p>
        <div style="background: #f8fafc; border-left: 4px solid #667eea; padding: 16px 20px; margin: 20px 0; border-radius: 0 8px 8px 0;">
          <h3 style="margin: 0 0 12px 0; color: #1e293b;">📅 Interview Details</h3>
          <p style="margin: 4px 0; color: #475569;"><strong>Date:</strong> {interview_date}</p>
          <p style="margin: 4px 0; color: #475569;"><strong>Time:</strong> {interview_time}</p>
          <p style="margin: 4px 0; color: #475569;"><strong>Duration:</strong> {duration} minutes</p>
          <p style="margin: 4px 0; color: #475569;"><strong>Interviewer:</strong> {interviewer_name}</p>
          {meeting_info}
        </div>
        <div style="background: #f0fdf4; border: 1px solid #bbf7d0; padding: 16px 20px; margin: 20px 0; border-radius: 8px;">
          <p style="margin: 0; color: #166534;"><strong>Your ATS Score:</strong> {ats_score}/100</p>
          {f'<p style="margin: 4px 0; color: #166534;"><strong>AI Recommendation:</strong> {ai_rec}</p>' if ai_rec else ''}
          {f'<p style="margin: 8px 0 0 0; color: #15803d; font-style: italic;">{ai_summary}</p>' if ai_summary else ''}
        </div>
        <p style="color: #6b7280; font-size: 14px; margin-top: 24px;">Please confirm your availability by replying to this email. A calendar invite is attached for your convenience.</p>
        <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 24px 0;" />
        <p style="color: #9ca3af; font-size: 12px; margin: 0;">This is an automated message from Resume Screening AI | HCL Hackathon Lucknow 2026</p>
      </div>
    </div>
    """

    if send_email and candidate_email and resend.api_key:
        try:
            # Read ICS file for attachment
            ics_content = None
            if ics_path and os.path.exists(ics_path):
                with open(ics_path, "rb") as f:
                    import base64
                    ics_content = base64.b64encode(f.read()).decode("utf-8")

            email_params = {
                "from": SENDER_EMAIL,
                "to": candidate_email,
                "subject": f"🎉 Interview Invitation - You've been shortlisted!",
                "html": email_html,
            }

            if ics_content:
                email_params["attachments"] = [
                    {
                        "filename": "interview_invite.ics",
                        "content": ics_content,
                        "content_type": "text/calendar",
                    }
                ]

            r = resend.Emails.send(email_params)
            response["email_sent"] = True
            response["email_id"] = r.get("id", "") if isinstance(r, dict) else str(r)
            response["message"] = f"✅ {candidate_name} shortlisted & email sent!"
            print(f"[EMAIL] Sent to {candidate_email}, ID: {response['email_id']}")
        except Exception as e:
            print(f"[EMAIL] Failed to send to {candidate_email}: {e}")
            response["email_sent"] = False
            response["email_error"] = str(e)
            response["message"] = f"✅ {candidate_name} shortlisted, but email failed: {str(e)[:100]}"
    elif not candidate_email:
        response["email_sent"] = False
        response["email_error"] = "No email address found in resume"
    elif not resend.api_key:
        response["email_sent"] = False
        response["email_error"] = "Resend API key not configured"

    return response


# ─────────────────────────────────────────────
# 5. Download Calendar Invite
# ─────────────────────────────────────────────
@app.get("/api/download-invite/{file_id}")
async def download_invite(file_id: str):
    """Download the .ics calendar invite file."""
    # Find matching .ics file
    for filename in os.listdir(UPLOAD_DIR):
        if filename.endswith(".ics") and file_id in filename:
            return FileResponse(
                path=os.path.join(UPLOAD_DIR, filename),
                media_type="text/calendar",
                filename=filename
            )
    raise HTTPException(status_code=404, detail="Invite file not found.")


# ─────────────────────────────────────────────
# Health Check
# ─────────────────────────────────────────────
@app.get("/api/health")
async def health():
    return {"status": "ok", "message": "Resume Screening AI is running 🚀"}


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000)
