import pdfplumber
import re
from typing import Dict, List, Optional
from datetime import datetime


def extract_text_from_pdf(file_path: str) -> str:
    """Extract all text from a PDF resume."""
    text = ""
    with pdfplumber.open(file_path) as pdf:
        for page in pdf.pages:
            page_text = page.extract_text()
            if page_text:
                text += page_text + "\n"
    return text


def parse_resume(text: str) -> Dict:
    """Parse resume text and extract structured fields."""
    resume_data = {
        "name": extract_name(text),
        "email": extract_email(text),
        "phone": extract_phone(text),
        "skills": extract_skills(text),
        "experience": extract_experience(text),
        "education": extract_education(text),
    }
    return resume_data


# Common job titles to skip when looking for names
JOB_TITLES = [
    "software engineer", "data scientist", "web developer", "frontend developer",
    "backend developer", "full stack developer", "devops engineer", "qa engineer",
    "project manager", "product manager", "business analyst", "data analyst",
    "machine learning engineer", "cloud engineer", "system administrator",
    "technical lead", "team lead", "senior developer", "junior developer",
    "intern", "trainee", "associate", "consultant", "architect", "designer",
    "ui developer", "ux designer", "mobile developer", "ios developer",
    "android developer", "test engineer", "automation engineer", "sde",
    "software developer", "programmer", "analyst", "manager", "engineer",
    "objective", "summary", "profile", "about me", "career objective",
]

SECTION_HEADERS = [
    "technical skills", "skills", "education", "experience", "work experience",
    "projects", "certifications", "awards", "achievements", "contact",
    "objective", "summary", "profile", "references", "publications",
    "core competencies", "technologies", "employment", "qualification",
    "awards & achievements", "certifications", "work experience",
]


def extract_name(text: str) -> str:
    """Extract candidate name from resume text."""
    lines = text.strip().split("\n")

    candidates = []
    for i, line in enumerate(lines[:8]):  # Check first 8 lines
        line = line.strip()
        if not line or len(line) < 2:
            continue

        # Skip lines with email
        if "@" in line:
            continue

        # Skip lines that are section headers
        if line.lower().strip() in SECTION_HEADERS:
            continue

        # Skip lines that are purely job titles
        line_lower = line.lower().strip()
        if line_lower in JOB_TITLES:
            continue

        # Skip lines with phone numbers (10+ consecutive digits)
        digits_only = re.sub(r'\D', '', line)
        if len(digits_only) >= 7:
            # But check if line also has a name part (e.g. "52118069_NAMAN JAIN")
            # Try to extract name portion after ID
            name_part = re.sub(r'^\d+[_\-\s]*', '', line).strip()
            if name_part and len(name_part) > 2:
                # Check the extracted part isn't a job title
                if name_part.lower() not in JOB_TITLES:
                    candidates.append((i, name_part))
            continue

        # Skip lines that look like addresses (contain city/state/country/zip patterns)
        if re.search(r'\b(india|usa|uk|city|state|street|road|lane|nagar|colony)\b', line, re.IGNORECASE):
            if "|" in line or "," in line:
                continue

        # Skip very long lines (likely paragraphs, not names)
        if len(line) > 60:
            continue

        # Good candidate: short line with mostly letters, 2-4 words
        words = line.split()
        if 1 <= len(words) <= 5:
            alpha_ratio = sum(1 for c in line if c.isalpha()) / max(len(line), 1)
            if alpha_ratio > 0.7:
                candidates.append((i, line))

    # Return the first (earliest) candidate
    if candidates:
        return candidates[0][1].title() if candidates[0][1].isupper() else candidates[0][1]

    return "Unknown"


def extract_email(text: str) -> Optional[str]:
    """Extract email address from resume text."""
    email_pattern = r'[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}'
    match = re.search(email_pattern, text)
    return match.group(0) if match else None


def extract_phone(text: str) -> Optional[str]:
    """Extract phone number from resume text."""
    phone_patterns = [
        r'\+?\d{1,3}[-.\s]?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}',
        r'\d{10}',
        r'\d{3}[-.\s]\d{3}[-.\s]\d{4}',
    ]
    for pattern in phone_patterns:
        match = re.search(pattern, text)
        if match:
            return match.group(0)
    return None


def extract_skills(text: str) -> List[str]:
    """Extract skills from resume text."""
    skills_section = ""
    lines = text.split("\n")
    in_skills = False

    for line in lines:
        if re.match(r'^(skills|technical skills|core competencies|technologies)', line.strip(), re.IGNORECASE):
            in_skills = True
            continue
        elif in_skills and re.match(r'^(experience|education|projects|work|employment|certifications|awards)', line.strip(), re.IGNORECASE):
            break
        elif in_skills:
            skills_section += line + " "

    if skills_section:
        # Split by common delimiters
        skills = re.split(r'[,|\n;]', skills_section)
        skills = [s.strip().strip('-').strip('').strip() for s in skills if s.strip() and len(s.strip()) > 1]
        return skills

    # Fallback: look for known tech skills in entire text
    known_skills = [
        "Python", "Java", "JavaScript", "TypeScript", "React", "Angular", "Vue",
        "Node.js", "Express", "Django", "Flask", "FastAPI", "Spring Boot",
        "SQL", "PostgreSQL", "MySQL", "MongoDB", "Redis", "Docker", "Kubernetes",
        "AWS", "Azure", "GCP", "Git", "Linux", "HTML", "CSS", "REST API",
        "Machine Learning", "Deep Learning", "NLP", "TensorFlow", "PyTorch",
        "Pandas", "NumPy", "Scikit-learn", "Power BI", "Tableau",
        "C++", "C#", ".NET", "Go", "Rust", "Swift", "Kotlin", "R",
        "Agile", "Scrum", "CI/CD", "Jenkins", "Terraform",
        "Selenium", "Playwright", "API Testing", "Manual Testing",
        "Regression Testing", "Automation Testing", "Azure DevOps",
        "React JS", "n8n",
    ]
    found = []
    text_lower = text.lower()
    for skill in known_skills:
        if skill.lower() in text_lower:
            found.append(skill)
    return found


def extract_experience(text: str) -> str:
    """Extract years of experience from resume text."""
    # Method 1: Explicit mention
    patterns = [
        r'(\d+)\+?\s*(?:years?|yrs?)\s*(?:of)?\s*(?:experience|exp)',
        r'experience\s*[:\-]?\s*(\d+)\+?\s*(?:years?|yrs?)',
    ]
    for pattern in patterns:
        match = re.search(pattern, text, re.IGNORECASE)
        if match:
            return f"{match.group(1)}+ years"

    # Method 2: Calculate from work dates
    date_ranges = extract_work_dates(text)
    if date_ranges:
        total_months = 0
        for start, end in date_ranges:
            months = (end.year - start.year) * 12 + (end.month - start.month)
            total_months += max(months, 0)

        if total_months > 0:
            years = total_months / 12
            if years >= 1:
                return f"{years:.1f} years"
            else:
                return f"{total_months} months"

    return "Not specified"


def extract_work_dates(text: str) -> list:
    """Extract date ranges from work experience section."""
    # Common date formats: "Jan 2020 - Present", "2020 - 2023", "Aug 2022 - April 2025"
    month_map = {
        'jan': 1, 'january': 1, 'feb': 2, 'february': 2, 'mar': 3, 'march': 3,
        'apr': 4, 'april': 4, 'may': 5, 'jun': 6, 'june': 6,
        'jul': 7, 'july': 7, 'aug': 8, 'august': 8, 'sep': 9, 'september': 9,
        'oct': 10, 'october': 10, 'nov': 11, 'november': 11, 'dec': 12, 'december': 12,
    }

    date_ranges = []
    now = datetime.now()

    # Pattern: "Month Year - Month Year" or "Month Year - Present"
    pattern = r'(?:(\w+)\s+)?(\d{4})\s*[---to]+\s*(?:(present|current|now|till\s*date|ongoing)|(?:(\w+)\s+)?(\d{4}))'
    matches = re.finditer(pattern, text, re.IGNORECASE)

    for m in matches:
        start_month_str = m.group(1)
        start_year = int(m.group(2))
        is_present = m.group(3)
        end_month_str = m.group(4)
        end_year_str = m.group(5)

        # Validate year range
        if start_year < 1990 or start_year > now.year + 1:
            continue

        start_month = 1
        if start_month_str and start_month_str.lower() in month_map:
            start_month = month_map[start_month_str.lower()]

        if is_present:
            end_date = now
        else:
            end_year = int(end_year_str) if end_year_str else start_year
            if end_year < 1990 or end_year > now.year + 1:
                continue
            end_month = 1
            if end_month_str and end_month_str.lower() in month_map:
                end_month = month_map[end_month_str.lower()]
            end_date = datetime(end_year, end_month, 1)

        start_date = datetime(start_year, start_month, 1)

        # Only include reasonable durations (not education years)
        duration_months = (end_date.year - start_date.year) * 12 + (end_date.month - start_date.month)
        if 0 < duration_months <= 240:  # Up to 20 years
            date_ranges.append((start_date, end_date))

    return date_ranges


def extract_education(text: str) -> str:
    """Extract education details."""
    education_section = ""
    lines = text.split("\n")
    in_education = False

    for line in lines:
        if re.match(r'^(education|academic|qualification)', line.strip(), re.IGNORECASE):
            in_education = True
            continue
        elif in_education and re.match(r'^(experience|skills|projects|work|certifications|awards)', line.strip(), re.IGNORECASE):
            break
        elif in_education:
            education_section += line.strip() + " "

    return education_section.strip() if education_section.strip() else "Not specified"
