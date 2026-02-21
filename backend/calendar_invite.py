from datetime import datetime, timedelta
from icalendar import Calendar, Event
import smtplib
from email.mime.multipart import MIMEMultipart
from email.mime.base import MIMEBase
from email.mime.text import MIMEText
from email import encoders
import os
from typing import Optional


def create_calendar_invite(
    candidate_name: str,
    candidate_email: str,
    interview_datetime: datetime,
    duration_minutes: int = 30,
    interviewer_name: str = "HR Team",
    company_name: str = "Our Company",
    meeting_link: Optional[str] = None,
) -> str:
    """Create an .ics calendar invite file."""

    cal = Calendar()
    cal.add("prodid", "-//Resume Screening AI//EN")
    cal.add("version", "2.0")
    cal.add("method", "REQUEST")

    event = Event()
    event.add("summary", f"Interview - {candidate_name} | {company_name}")
    event.add("dtstart", interview_datetime)
    event.add("dtend", interview_datetime + timedelta(minutes=duration_minutes))
    event.add("dtstamp", datetime.now())

    description = f"""
Dear {candidate_name},

Congratulations! Your resume has been shortlisted for the next round.

Interview Details:
- Date: {interview_datetime.strftime('%B %d, %Y')}
- Time: {interview_datetime.strftime('%I:%M %p')}
- Duration: {duration_minutes} minutes
- Interviewer: {interviewer_name}
"""
    if meeting_link:
        description += f"- Meeting Link: {meeting_link}\n"

    description += f"""
Please be prepared with:
1. A copy of your resume
2. Any relevant portfolio/projects
3. Valid ID proof

Best regards,
{company_name} HR Team
"""

    event.add("description", description)
    event.add("location", meeting_link or "To be shared")
    event.add("organizer", f"mailto:hr@{company_name.lower().replace(' ', '')}.com")
    event.add("attendee", f"mailto:{candidate_email}")

    cal.add_component(event)

    # Save .ics file
    filename = f"invite_{candidate_name.replace(' ', '_')}.ics"
    filepath = os.path.join("uploads", filename)
    with open(filepath, "wb") as f:
        f.write(cal.to_ical())

    return filepath


def send_shortlist_email(
    candidate_name: str,
    candidate_email: str,
    ics_filepath: str,
    smtp_host: str = "smtp.gmail.com",
    smtp_port: int = 587,
    sender_email: str = "",
    sender_password: str = "",
    company_name: str = "Our Company",
) -> bool:
    """Send shortlist notification email with calendar invite attached."""
    try:
        msg = MIMEMultipart()
        msg["From"] = sender_email
        msg["To"] = candidate_email
        msg["Subject"] = f"🎉 Congratulations! You've been shortlisted - {company_name}"

        body = f"""
        <html>
        <body>
            <h2>Dear {candidate_name},</h2>
            <p>We are pleased to inform you that your resume has been <strong>shortlisted</strong>
            for the next round of our recruitment process.</p>
            <p>Please find the interview details in the attached calendar invite.</p>
            <p>We look forward to meeting you!</p>
            <br>
            <p>Best regards,<br>{company_name} HR Team</p>
        </body>
        </html>
        """
        msg.attach(MIMEText(body, "html"))

        # Attach .ics file
        with open(ics_filepath, "rb") as f:
            part = MIMEBase("text", "calendar", method="REQUEST")
            part.set_payload(f.read())
            encoders.encode_base64(part)
            part.add_header("Content-Disposition", "attachment", filename="interview_invite.ics")
            msg.attach(part)

        # Send email
        with smtplib.SMTP(smtp_host, smtp_port) as server:
            server.starttls()
            server.login(sender_email, sender_password)
            server.send_message(msg)

        return True
    except Exception as e:
        print(f"Error sending email: {e}")
        return False