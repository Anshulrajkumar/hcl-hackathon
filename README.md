# Resume Screening AI

An intelligent resume screening platform built for the **HCL Hackathon Lucknow 2026**. Upload resumes, define required skills, and let AI analyze and rank candidates automatically.

![React](https://img.shields.io/badge/React-18.2-blue)
![FastAPI](https://img.shields.io/badge/FastAPI-0.104.1-green)
![Python](https://img.shields.io/badge/Python-3.10+-yellow)
![Groq AI](https://img.shields.io/badge/Groq_AI-LLaMA_3.3-orange)

---

## Features

- **PDF Resume Parsing** — Extracts name, email, phone, skills, education, and work experience from uploaded PDFs
- **AI-Powered Analysis** — Uses Groq AI (LLaMA 3.3 70B) to generate ATS scores, recommendations, strengths, and weaknesses
- **Smart ATS Scoring** — Calculates skill match percentage, experience score, and education score
- **Dashboard** — Visual stats with score distribution and skill availability charts
- **Search, Filter & Sort** — Quickly find candidates by name, email, or score range
- **Bulk Shortlisting** — Select multiple candidates and shortlist them in one click
- **Email Notifications** — Sends shortlist emails with calendar invites (.ics) via Resend
- **CSV Export** — Download candidate data as a CSV file
- **Dark Mode** — Toggle between light and dark themes
- **Candidate Detail Modal** — Click any candidate row to see a full AI-generated breakdown

---

## Tech Stack

| Layer      | Technology                                  |
| ---------- | ------------------------------------------- |
| Frontend   | React 18, Axios, React-Toastify             |
| Backend    | FastAPI, Uvicorn, Pydantic                   |
| AI Engine  | Groq SDK (LLaMA 3.3 70B / Mixtral 8x7B)    |
| PDF Parser | pdfplumber                                   |
| Email      | Resend API                                   |
| Calendar   | icalendar (.ics generation)                  |
| Styling    | Custom CSS (Coral/Salmon theme, CSS vars)    |

---

## Project Structure

```
hcl hackathon/
├── backend/
│   ├── main.py               # FastAPI server & API endpoints
│   ├── resume_parser.py       # PDF text extraction & structured parsing
│   ├── gemini_analyzer.py     # Groq AI resume analysis
│   ├── ats_scorer.py          # ATS score calculation & ranking
│   ├── calendar_invite.py     # ICS calendar invite generation
│   ├── .env                   # API keys (not committed)
│   └── uploads/               # Uploaded resume PDFs
├── frontend/
│   ├── public/
│   │   └── index.html
│   ├── src/
│   │   ├── App.js             # Main app component (step wizard)
│   │   ├── App.css            # Global styles & theme variables
│   │   ├── index.js           # React entry point
│   │   └── components/
│   │       ├── SkillsInput.js      # Required skills input (Step 1)
│   │       ├── ResumeUpload.js     # PDF upload & processing (Step 2)
│   │       ├── Dashboard.js        # Stats & charts overview
│   │       ├── ResumeTable.js      # Candidate results table (Step 3)
│   │       ├── CandidateDetail.js  # Detailed candidate modal
│   │       └── ShortlistAction.js  # Shortlist & email action
│   └── package.json
├── requirements.txt           # Python dependencies
└── README.md
```

---

## Prerequisites

Before starting, make sure you have the following installed:

1. **Node.js** (v16 or higher) — [Download](https://nodejs.org/)
2. **Python 3.10+** — [Download](https://www.python.org/downloads/) or use Conda
3. **pip** (comes with Python)
4. **Git** (optional, for cloning)

Verify installations:

```bash
node --version      # should print v16.x or higher
npm --version       # should print 8.x or higher
python --version    # should print 3.10.x or higher
pip --version
```

---

## Setup Instructions

### Step 1 — Clone / Download the Project

```bash
git clone <your-repo-url>
cd "hcl hackathon"
```

Or if you already have the folder, just open a terminal in the project root.

---

### Step 2 — Backend Setup

#### 2.1 Navigate to the backend folder

```bash
cd backend
```

#### 2.2 (Optional) Create a virtual environment

Using **conda**:
```bash
conda create -n resume_ai python=3.10 -y
conda activate resume_ai
```

Or using **venv**:
```bash
python -m venv venv

# Windows
venv\Scripts\activate

# macOS/Linux
source venv/bin/activate
```

#### 2.3 Install Python dependencies

```bash
pip install -r ../requirements.txt
```

This installs:
- `fastapi` — Web framework
- `uvicorn` — ASGI server
- `python-multipart` — File upload handling
- `pdfplumber` — PDF text extraction
- `python-dotenv` — Environment variable loading
- `icalendar` — Calendar invite generation
- `pydantic` — Data validation
- `groq` — Groq AI SDK (LLaMA models)
- `resend` — Email sending API

#### 2.4 Create the `.env` file

Create a file named `.env` inside the `backend/` folder:

```env
GROQ_API_KEY=your_groq_api_key_here
RESEND_API_KEY=your_resend_api_key_here
SENDER_EMAIL=onboarding@resend.dev
```

**How to get API keys:**

- **Groq API Key**: Sign up at [console.groq.com](https://console.groq.com/) and create an API key (free tier available)
- **Resend API Key**: Sign up at [resend.com](https://resend.com/) and create an API key (free tier: 100 emails/day)

#### 2.5 Start the backend server

```bash
python main.py
```

The server will start at **http://localhost:8000**.

You should see:
```
INFO:     Uvicorn running on http://0.0.0.0:8000 (Press CTRL+C to quit)
```

> **Tip:** Keep this terminal open and running.

---

### Step 3 — Frontend Setup

Open a **new terminal** window/tab.

#### 3.1 Navigate to the frontend folder

```bash
cd frontend
```

#### 3.2 Install Node.js dependencies

```bash
npm install
```

This will install all packages listed in `package.json` (React, Axios, React-Toastify, etc.) and create the `node_modules/` folder.

#### 3.3 Start the frontend dev server

```bash
npm start
```

The React app will start and automatically open in your browser at **http://localhost:3000** (or the next available port like 3001, 3002, etc.).

> **Note:** The app supports ports 3000–3004 for CORS. If it opens on a different port, the backend will still accept requests.

---

## How to Use

1. **Set Required Skills** (Step 1)
   - Type skills one by one and press Enter, or click the preset quick-add buttons
   - Click "Continue" when done

2. **Upload Resumes** (Step 2)
   - Drag & drop PDF files or click to browse
   - Upload multiple resumes at once
   - The system extracts text and parses structured data automatically

3. **View Results** (Step 3)
   - See all candidates in a ranked table with ATS scores
   - Click "Analyze with AI" to get AI-powered insights for each candidate
   - Use the search bar to filter by name or email
   - Sort by score, name, or experience
   - Toggle the Dashboard for visual stats

4. **Shortlist Candidates**
   - Click the shortlist button on any candidate row
   - Enter the candidate's email and interview date/time
   - The system sends an email with a calendar invite (.ics attachment)
   - Use "Bulk Shortlist" to shortlist multiple candidates at once

5. **Export Data**
   - Click the CSV export button to download all candidate data

---

## API Endpoints

| Method | Endpoint                      | Description                        |
| ------ | ----------------------------- | ---------------------------------- |
| POST   | `/api/skills/json`            | Set required skills for a session  |
| POST   | `/api/upload`                 | Upload resume PDFs                 |
| GET    | `/api/resumes/{session_id}`   | Get all parsed resumes             |
| POST   | `/api/analyze/{session_id}`   | Run AI analysis on resumes         |
| POST   | `/api/shortlist`              | Shortlist & email a candidate      |
| GET    | `/api/health`                 | Health check                       |

---

## Troubleshooting

| Issue | Solution |
| ----- | -------- |
| `npm install` fails | Delete `node_modules` and `package-lock.json`, then run `npm install` again |
| Backend won't start | Make sure you activated the correct Python environment and installed all dependencies |
| "Network Error" in browser | Ensure the backend is running on port 8000 and CORS matches your frontend port |
| AI analysis fails | Check that your `GROQ_API_KEY` in `.env` is valid and has quota remaining |
| Email sending fails | Verify your `RESEND_API_KEY` in `.env` is valid |
| Resume name parsed incorrectly | The parser handles common PDF formats; highly unusual layouts may need manual review |

---

## Quick Start (TL;DR)

```bash
# Terminal 1 — Backend
cd backend
pip install -r ../requirements.txt
# Create .env with your API keys (see Step 2.4)
python main.py

# Terminal 2 — Frontend
cd frontend
npm install
npm start
```

---

## License

Built for HCL Hackathon Lucknow 2026.
