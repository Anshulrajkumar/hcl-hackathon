from groq import Groq
from dotenv import load_dotenv
import os
import json
import re

load_dotenv()

GROQ_API_KEY = os.getenv("GROQ_API_KEY")

client = None
if GROQ_API_KEY:
    client = Groq(api_key=GROQ_API_KEY)


def analyze_resume_with_ai(resume_text: str, required_skills: list, parsed_data: dict) -> dict:
    """
    Use Groq (Llama) to deeply analyze a resume against required skills.
    Returns AI-generated ATS score, strengths, weaknesses, and recommendations.
    """
    if not client:
        return {"error": "Groq API key not configured"}

    prompt = f"""You are an expert HR recruiter and ATS (Applicant Tracking System) analyst.

Analyze the following resume against the required skills for the job position.

**Required Skills:** {', '.join(required_skills)}

**Resume Text:**
{resume_text[:4000]}

**Already Parsed Data:**
- Name: {parsed_data.get('name', 'Unknown')}
- Email: {parsed_data.get('email', 'N/A')}
- Skills Found: {', '.join(parsed_data.get('skills', []))}
- Experience: {parsed_data.get('experience', 'Not specified')}
- Education: {parsed_data.get('education', 'Not specified')}

Please provide a detailed analysis in the following JSON format ONLY (no markdown, no extra text):
{{
    "ai_ats_score": <number 0-100>,
    "skill_match_score": <number 0-100>,
    "experience_score": <number 0-100>,
    "education_score": <number 0-100>,
    "matched_skills": [<list of required skills found in resume>],
    "missing_skills": [<list of required skills NOT found in resume>],
    "additional_skills": [<list of other valuable skills found beyond required>],
    "experience_years": "<estimated years of experience>",
    "experience_level": "<Junior/Mid/Senior/Lead>",
    "strengths": [<top 3-4 strengths of this candidate>],
    "weaknesses": [<top 2-3 areas of improvement or concerns>],
    "recommendation": "<Strong Hire/Hire/Maybe/No Hire>",
    "summary": "<2-3 sentence summary assessment of the candidate>",
    "fit_percentage": <number 0-100 how well candidate fits the role>
}}

Be accurate and fair. Score based on actual evidence in the resume. Do not hallucinate skills that aren't mentioned.
IMPORTANT: Return ONLY valid JSON, no markdown code blocks, no extra text."""

    models_to_try = ["llama-3.3-70b-versatile", "llama-3.1-8b-instant", "mixtral-8x7b-32768"]
    last_error = None

    for model_name in models_to_try:
        try:
            response = client.chat.completions.create(
                model=model_name,
                messages=[
                    {"role": "system", "content": "You are an expert HR/ATS analyst. Always respond with valid JSON only, no markdown."},
                    {"role": "user", "content": prompt}
                ],
                temperature=0.3,
                max_tokens=2000,
            )

            response_text = response.choices[0].message.content.strip()

            # Clean up response - remove markdown code blocks if present
            response_text = re.sub(r'^```json\s*', '', response_text)
            response_text = re.sub(r'^```\s*', '', response_text)
            response_text = re.sub(r'\s*```$', '', response_text)
            response_text = response_text.strip()

            # Parse JSON response
            ai_analysis = json.loads(response_text)

            # Validate and ensure required fields exist
            ai_analysis.setdefault("ai_ats_score", 0)
            ai_analysis.setdefault("matched_skills", [])
            ai_analysis.setdefault("missing_skills", [])
            ai_analysis.setdefault("additional_skills", [])
            ai_analysis.setdefault("strengths", [])
            ai_analysis.setdefault("weaknesses", [])
            ai_analysis.setdefault("recommendation", "Maybe")
            ai_analysis.setdefault("summary", "Analysis completed.")
            ai_analysis.setdefault("fit_percentage", 0)
            ai_analysis.setdefault("experience_level", "Unknown")
            ai_analysis.setdefault("experience_years", "Unknown")

            print(f"[AI] {model_name} analyzed resume successfully (score: {ai_analysis.get('ai_ats_score')})")
            return ai_analysis

        except json.JSONDecodeError as e:
            return {
                "error": f"Failed to parse AI response: {str(e)}",
                "raw_response": response_text[:500] if 'response_text' in dir() else "No response",
                "ai_ats_score": 0,
                "recommendation": "Error",
                "summary": "AI analysis failed to parse properly.",
            }
        except Exception as e:
            last_error = str(e)
            print(f"[AI] {model_name} failed: {last_error}")
            continue  # Try next model

    return {
        "error": last_error or "All models failed",
        "ai_ats_score": 0,
        "recommendation": "Error",
        "summary": f"AI analysis failed: {last_error}",
    }
