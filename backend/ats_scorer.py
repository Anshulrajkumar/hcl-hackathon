from typing import List, Dict
import re


def calculate_ats_score(resume_data: Dict, required_skills: List[str]) -> Dict:
    """
    Calculate ATS score based on skill matching between
    resume and HR-specified required skills.

    Scoring Rubric:
    - Skill Match (70%): How many required skills are found in resume
    - Experience Mentioned (15%): Whether experience section exists
    - Education Mentioned (10%): Whether education section exists
    - Contact Info (5%): Whether email/phone are present
    """
    if not required_skills:
        return {"score": 0, "matched_skills": [], "missing_skills": [], "breakdown": {}}

    # --- 1. Skill Matching (70% weight) ---
    resume_skills_lower = [s.lower().strip() for s in resume_data.get("skills", [])]
    resume_text_lower = " ".join(resume_skills_lower)

    # Also check the full resume text for skills (in case parser missed some)
    all_text = " ".join(resume_skills_lower)

    matched_skills = []
    missing_skills = []

    for req_skill in required_skills:
        req_lower = req_skill.lower().strip()
        found = False
        for res_skill in resume_skills_lower:
            if req_lower in res_skill or res_skill in req_lower:
                found = True
                break
        if found:
            matched_skills.append(req_skill)
        else:
            missing_skills.append(req_skill)

    skill_ratio = len(matched_skills) / len(required_skills) if required_skills else 0
    skill_score = skill_ratio * 70

    # --- 2. Experience Score (15% weight) ---
    experience = resume_data.get("experience", "Not specified")
    experience_score = 15 if experience != "Not specified" else 0

    # --- 3. Education Score (10% weight) ---
    education = resume_data.get("education", "Not specified")
    education_score = 10 if education != "Not specified" else 0

    # --- 4. Contact Info Score (5% weight) ---
    contact_score = 0
    if resume_data.get("email"):
        contact_score += 2.5
    if resume_data.get("phone"):
        contact_score += 2.5

    # --- Total ---
    total_score = round(skill_score + experience_score + education_score + contact_score, 1)

    return {
        "score": total_score,
        "matched_skills": matched_skills,
        "missing_skills": missing_skills,
        "breakdown": {
            "skill_match": round(skill_score, 1),
            "experience": experience_score,
            "education": education_score,
            "contact_info": contact_score,
        }
    }


def rank_resumes(resumes: List[Dict]) -> List[Dict]:
    """Sort resumes by ATS score in descending order."""
    return sorted(resumes, key=lambda x: x.get("ats_score", {}).get("score", 0), reverse=True)