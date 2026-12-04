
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
# SEND OTP THROUGH BREVO EMAIL API
# --------------------------------------------------
def send_verification_email(receiver_email, full_name, otp):

    # Read Brevo credentials from Render environment variables.
    api_key = os.getenv("BREVO_API_KEY")
    sender_email = os.getenv("MAIL_DEFAULT_SENDER_EMAIL")
    sender_name = os.getenv("MAIL_DEFAULT_SENDER_NAME", "MarketSphere")

    if not api_key:
        raise ValueError("BREVO_API_KEY is missing")

    if not sender_email:
        raise ValueError("MAIL_DEFAULT_SENDER_EMAIL is missing")

    # Escape values before inserting them into HTML.
    safe_name = escape(full_name or "Customer")
    safe_otp = escape(otp)

    # Plain-text email content.
    text_content = f"""
Hello {full_name or 'Customer'},

Your MarketSphere verification OTP is: {otp}

This OTP is valid for 10 minutes.

If you did not request this code, please ignore this email.

Thank you,
MarketSphere Team
"""

    # HTML email content.
    html_content = f"""
    <html>
        <body style="font-family: Arial, sans-serif;">
            <h2>MarketSphere</h2>

            <p>Hello {safe_name},</p>

            <p>Your verification OTP is:</p>

            <div style="
                background: #f1f5f2;
                padding: 18px;
                text-align: center;
                font-size: 30px;
                font-weight: bold;
                letter-spacing: 8px;
                color: #28584b;
            ">
                {safe_otp}
            </div>

            <p>This OTP is valid for <strong>10 minutes</strong>.</p>

            <p>If you did not request this code, ignore this email.</p>

            <p>Thank you,<br>MarketSphere Team</p>
        </body>
    </html>
    """

    # Brevo transactional email API payload.
    payload = {
        "sender": {
            "name": sender_name,
            "email": sender_email
        },
        "to": [
            {
                "email": receiver_email,
                "name": full_name or "Customer"
            }
        ],
        "subject": "Your MarketSphere OTP",
        "textContent": text_content,
        "htmlContent": html_content
    }

    # Prepare the HTTPS API request.
    request = urllib.request.Request(
        "https://api.brevo.com/v3/smtp/email",
        data=json.dumps(payload).encode("utf-8"),
        headers={
            "api-key": api_key,
            "Content-Type": "application/json",
            "Accept": "application/json",
            "User-Agent": "MarketSphere-Mailer/1.0"
        },
        method="POST"
    )

    # Send email using HTTPS instead of SMTP.
    try:
        with urllib.request.urlopen(request, timeout=20) as response:

            result = json.loads(
                response.read().decode("utf-8")
            )

            if response.status not in (200, 201):
                raise RuntimeError("Brevo email request failed")

            return True

    except urllib.error.HTTPError as error:

        error_message = error.read().decode(
            "utf-8",
            errors="replace"
        )

        raise RuntimeError(
            f"Brevo email API error ({error.code}): {error_message}"
        ) from error

    except urllib.error.URLError as error:

        raise RuntimeError(
            f"Could not connect to Brevo: {error.reason}"
        ) from error
