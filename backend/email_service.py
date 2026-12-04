
import os
import json
import secrets
import urllib.request
import urllib.error

from datetime import datetime, timedelta
from html import escape
from werkzeug.security import generate_password_hash


# --------------------------------------------------
# GENERATE A SIX-DIGIT OTP
# --------------------------------------------------
def generate_otp():
    return str(secrets.randbelow(900000) + 100000)


# --------------------------------------------------
# GENERATE AND STORE A HASHED OTP IN MYSQL
# --------------------------------------------------
def create_verification_otp(cursor, user_id):

    otp = generate_otp()

    otp_hash = generate_password_hash(otp)

    expires_at = datetime.now() + timedelta(minutes=10)

    # Insert a new OTP or replace the previous OTP.
    cursor.execute(
        """
        INSERT INTO email_verifications
            (user_id, otp_hash, expires_at, attempts)
        VALUES (%s, %s, %s, 0)
        ON DUPLICATE KEY UPDATE
            otp_hash = VALUES(otp_hash),
            expires_at = VALUES(expires_at),
            attempts = 0,
            created_at = CURRENT_TIMESTAMP
        """,
        (user_id, otp_hash, expires_at)
    )

    return otp


# --------------------------------------------------
# SEND OTP THROUGH RESEND EMAIL API
# --------------------------------------------------
def send_verification_email(receiver_email, full_name, otp):

    # Read API credentials from Render environment variables.
    api_key = os.getenv("RESEND_API_KEY")

    sender_email = os.getenv(
        "MAIL_DEFAULT_SENDER",
        "MarketSphere <onboarding@resend.dev>"
    )

    if not api_key:
        raise ValueError("Resend API key is missing")

    safe_name = escape(full_name)

    # Plain-text email content.
    text_content = f"""
Hello {full_name},

Welcome to MarketSphere!

Your email verification OTP is: {otp}

This OTP is valid for 10 minutes.

If you did not create this account, please ignore this email.

Thank you,
MarketSphere Team
"""

    # HTML email content.
    html_content = f"""
    <html>
        <body style="font-family: Arial, sans-serif;">
            <h2>Welcome to MarketSphere!</h2>

            <p>Hello {safe_name},</p>

            <p>Please verify your email address using this OTP:</p>

            <div style="
                background: #f1f5f2;
                padding: 18px;
                text-align: center;
                font-size: 30px;
                font-weight: bold;
                letter-spacing: 8px;
                color: #28584b;
            ">
                {otp}
            </div>

            <p>This OTP is valid for <strong>10 minutes</strong>.</p>

            <p>If you did not create this account, ignore this email.</p>

            <p>Thank you,<br>MarketSphere Team</p>
        </body>
    </html>
    """

    # Prepare the email API request.
    payload = {
        "from": sender_email,
        "to": [receiver_email],
        "subject": "Verify your MarketSphere account",
        "text": text_content,
        "html": html_content
    }

    request = urllib.request.Request(
        "https://api.resend.com/emails",
        data=json.dumps(payload).encode("utf-8"),
       headers={
    "Authorization": f"Bearer {api_key}",
    "Content-Type": "application/json",
    "Accept": "application/json",
    "User-Agent": "MarketSphere-Mailer/1.0"
},
        method="POST"
    )

    # Send the email using HTTPS instead of SMTP.
    try:
        with urllib.request.urlopen(request, timeout=20) as response:
            result = json.loads(response.read().decode("utf-8"))

            if response.status not in (200, 201):
                raise RuntimeError("Email API request failed")

            return True

    except urllib.error.HTTPError as error:
        error_message = error.read().decode("utf-8")
        raise RuntimeError(
            f"Resend email API error: {error_message}"
        ) from error

    except urllib.error.URLError as error:
        raise RuntimeError(
            f"Could not connect to email API: {error.reason}"
        ) from error
