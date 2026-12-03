
import re
from datetime import datetime, timedelta

from flask import Blueprint, request, jsonify, session
from werkzeug.security import (
    generate_password_hash,
    check_password_hash
)

from db import get_db_connection
from email_service import (
    create_verification_otp,
    send_verification_email
)
import secrets

# Create the authentication blueprint.
auth = Blueprint("auth", __name__, url_prefix="/api/auth")


# --------------------------------------------------
# VALIDATE PHONE NUMBER
# --------------------------------------------------
def validate_phone(phone):

    # Allow international numbers with optional +,
    # spaces, hyphens and parentheses.
    cleaned_phone = re.sub(r"[\s\-()]", "", phone)

    return bool(re.fullmatch(r"\+?[0-9]{7,15}", cleaned_phone))


# --------------------------------------------------
# BUYER REGISTRATION
# --------------------------------------------------
@auth.route("/register", methods=["POST"])
def register():

    data = request.get_json() or {}

    full_name = data.get("full_name", "").strip()
    email = data.get("email", "").strip().lower()
    phone = data.get("phone", "").strip()
    password = data.get("password", "")

    # Validate required fields.
    if not all([full_name, email, phone, password]):
        return jsonify({
            "message": "All fields are required"
        }), 400

    if len(full_name) > 100:
        return jsonify({
            "message": "Full name must not exceed 100 characters"
        }), 400

    if len(email) > 150 or not re.fullmatch(
        r"[^@\s]+@[^@\s]+\.[^@\s]+", email
    ):
        return jsonify({
            "message": "Enter a valid email address"
        }), 400

    if not validate_phone(phone):
        return jsonify({
            "message": "Enter a valid phone number"
        }), 400

    if len(password) < 8:
        return jsonify({
            "message": "Password must contain at least 8 characters"
        }), 400

    connection = get_db_connection()
    cursor = connection.cursor(dictionary=True)

    try:
        # Check whether the email is already registered.
        cursor.execute(
            "SELECT id FROM users WHERE email = %s",
            (email,)
        )

        if cursor.fetchone():
            return jsonify({
                "message": "Email already registered"
            }), 409

        password_hash = generate_password_hash(password)

        # Create a buyer with email verification disabled.
        cursor.execute(
            """
            INSERT INTO users
                (full_name, email, phone, password_hash,
                 role, email_verified)
            VALUES (%s, %s, %s, %s, 'buyer', 0)
            """,
            (full_name, email, phone, password_hash)
        )

        user_id = cursor.lastrowid

        # Generate and store the hashed OTP.
        otp = create_verification_otp(cursor, user_id)

        # Commit the account and OTP before sending email.
        connection.commit()

        # Send the OTP to the buyer.
        try:
            send_verification_email(email, full_name, otp)

        except Exception as email_error:
            print("Buyer verification email error:", email_error)

            # Remove the unsent OTP so the user can request another.
            cursor.execute(
                "DELETE FROM email_verifications WHERE user_id = %s",
                (user_id,)
            )
            connection.commit()

            return jsonify({
                "message": (
                    "Account created, but verification email could not "
                    "be sent. Please request a new OTP."
                ),
                "email": email,
                "verification_required": True
            }), 502

        return jsonify({
            "message": "Registration successful. Please verify your email.",
            "email": email,
            "verification_required": True
        }), 201

    except Exception as error:
        connection.rollback()
        print("Buyer registration error:", error)

        return jsonify({
            "message": "Registration failed"
        }), 500

    finally:
        cursor.close()
        connection.close()


# --------------------------------------------------
# VERIFY BUYER OR SELLER EMAIL
# --------------------------------------------------
@auth.route("/verify-email", methods=["POST"])
def verify_email():

    data = request.get_json() or {}

    email = data.get("email", "").strip().lower()
    otp = data.get("otp", "").strip()

    if not email or not otp:
        return jsonify({
            "message": "Email and OTP are required"
        }), 400

    if not re.fullmatch(r"[0-9]{6}", otp):
        return jsonify({
            "message": "Enter a valid six-digit OTP"
        }), 400

    connection = get_db_connection()
    cursor = connection.cursor(dictionary=True)

    try:
        # Lock the verification record while checking the OTP.
        cursor.execute(
            """
            SELECT
                u.id,
                u.email_verified,
                ev.otp_hash,
                ev.expires_at,
                ev.attempts
            FROM users u
            JOIN email_verifications ev
                ON ev.user_id = u.id
            WHERE u.email = %s
            FOR UPDATE
            """,
            (email,)
        )

        verification = cursor.fetchone()

        if not verification:
            return jsonify({
                "message": "Verification request not found. Request a new OTP."
            }), 404

        if verification["email_verified"]:
            return jsonify({
                "message": "Email is already verified"
            }), 200

        if verification["attempts"] >= 5:
            return jsonify({
                "message": "Too many incorrect attempts. Request a new OTP."
            }), 429

        # Check whether the OTP has expired.
        if datetime.now() > verification["expires_at"]:

            cursor.execute(
                """
                DELETE FROM email_verifications
                WHERE user_id = %s
                """,
                (verification["id"],)
            )

            connection.commit()

            return jsonify({
                "message": "OTP expired. Please request a new OTP."
            }), 400

        # Compare the submitted OTP with its stored hash.
        if not check_password_hash(
            verification["otp_hash"], otp
        ):

            cursor.execute(
                """
                UPDATE email_verifications
                SET attempts = attempts + 1
                WHERE user_id = %s
                """,
                (verification["id"],)
            )

            connection.commit()

            return jsonify({
                "message": "Incorrect OTP"
            }), 400

        # Mark the account as verified.
        cursor.execute(
            """
            UPDATE users
            SET email_verified = 1,
                updated_at = CURRENT_TIMESTAMP
            WHERE id = %s
            """,
            (verification["id"],)
        )

        # Remove the used OTP.
        cursor.execute(
            """
            DELETE FROM email_verifications
            WHERE user_id = %s
            """,
            (verification["id"],)
        )

        connection.commit()

        return jsonify({
            "message": "Email verified successfully. You can now log in."
        }), 200

    except Exception as error:
        connection.rollback()
        print("Email verification error:", error)

        return jsonify({
            "message": "Email verification failed"
        }), 500

    finally:
        cursor.close()
        connection.close()


# --------------------------------------------------
# RESEND EMAIL VERIFICATION OTP
# --------------------------------------------------
@auth.route("/resend-otp", methods=["POST"])
def resend_otp():

    data = request.get_json() or {}

    email = data.get("email", "").strip().lower()

    if not email:
        return jsonify({
            "message": "Email is required"
        }), 400

    connection = get_db_connection()
    cursor = connection.cursor(dictionary=True)

    try:
        # Find an unverified account.
        cursor.execute(
            """
            SELECT id, full_name, email_verified
            FROM users
            WHERE email = %s
            """,
            (email,)
        )

        user = cursor.fetchone()

        if not user:
            return jsonify({
                "message": "Unable to process this request"
            }), 404

        if user["email_verified"]:
            return jsonify({
                "message": "Email is already verified"
            }), 400

        # Apply a 60-second resend cooldown.
        cursor.execute(
            """
            SELECT created_at
            FROM email_verifications
            WHERE user_id = %s
            """,
            (user["id"],)
        )

        previous_otp = cursor.fetchone()

        if previous_otp:
            elapsed = (
                datetime.now() - previous_otp["created_at"]
            ).total_seconds()

            if elapsed < 60:
                return jsonify({
                    "message": "Please wait 60 seconds before requesting another OTP."
                }), 429

        # Generate and store a new OTP.
        otp = create_verification_otp(cursor, user["id"])
        connection.commit()

        # Send the new OTP.
        try:
            send_verification_email(
                email,
                user["full_name"],
                otp
            )

        except Exception as email_error:
            print("Resend OTP email error:", email_error)

            cursor.execute(
                """
                DELETE FROM email_verifications
                WHERE user_id = %s
                """,
                (user["id"],)
            )
            connection.commit()

            return jsonify({
                "message": "Unable to send OTP. Please try again."
            }), 502

        return jsonify({
            "message": "A new verification OTP has been sent."
        }), 200

    except Exception as error:
        connection.rollback()
        print("Resend OTP error:", error)

        return jsonify({
            "message": "Unable to resend OTP"
        }), 500

    finally:
        cursor.close()
        connection.close()


# --------------------------------------------------
# FORGOT PASSWORD - SEND RESET OTP
# --------------------------------------------------
@auth.route("/forgot-password", methods=["POST"])
def forgot_password():

    data = request.get_json() or {}
    email = data.get("email", "").strip().lower()

    if not email or not re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", email):
        return jsonify({"message": "Enter a valid email address"}), 400

    connection = get_db_connection()
    cursor = connection.cursor(dictionary=True)

    try:
        cursor.execute(
            """
            SELECT id, full_name, email_verified, status
            FROM users
            WHERE email = %s
            """,
            (email,)
        )

        user = cursor.fetchone()

        # Do not reveal whether an email address has an account.
        if not user or not user["email_verified"] or user["status"] != "active":
            return jsonify({
                "message": "If this email is registered, a reset OTP will be sent."
            }), 200

        # Apply a 60-second resend cooldown.
        cursor.execute(
            """
            SELECT created_at
            FROM password_resets
            WHERE user_id = %s
            """,
            (user["id"],)
        )

        previous_reset = cursor.fetchone()

        if previous_reset:
            elapsed = (
                datetime.now() - previous_reset["created_at"]
            ).total_seconds()

            if elapsed < 60:
                return jsonify({
                    "message": "Please wait 60 seconds before requesting another OTP."
                }), 429

        # Generate a secure six-digit OTP.
        otp = f"{secrets.randbelow(1000000):06d}"
        otp_hash = generate_password_hash(otp)

        # Store only the hashed OTP. It expires in 10 minutes.
        cursor.execute(
            """
            INSERT INTO password_resets
                (user_id, otp_hash, expires_at, attempts,
                 verified_at, reset_token_hash, reset_token_expires_at)
            VALUES (%s, %s, %s, 0, NULL, NULL, NULL)
            ON DUPLICATE KEY UPDATE
                otp_hash = VALUES(otp_hash),
                expires_at = VALUES(expires_at),
                attempts = 0,
                verified_at = NULL,
                reset_token_hash = NULL,
                reset_token_expires_at = NULL,
                created_at = CURRENT_TIMESTAMP
            """,
            (
                user["id"],
                otp_hash,
                datetime.now() + timedelta(minutes=10)
            )
        )

        connection.commit()

        # Send the OTP using the existing email service.
        try:
            send_verification_email(
                email,
                user["full_name"],
                otp
            )

        except Exception as email_error:
            print("Password reset email error:", email_error)

            cursor.execute(
                "DELETE FROM password_resets WHERE user_id = %s",
                (user["id"],)
            )
            connection.commit()

            return jsonify({
                "message": "Unable to send OTP. Please try again."
            }), 502

        return jsonify({
            "message": "Password reset OTP sent to your email.",
            "email": email
        }), 200

    except Exception as error:
        connection.rollback()
        print("Forgot password error:", error)

        return jsonify({
            "message": "Unable to process password reset"
        }), 500

    finally:
        cursor.close()
        connection.close()



# --------------------------------------------------
# RESEND PASSWORD RESET OTP
# --------------------------------------------------
@auth.route("/resend-reset-otp", methods=["POST"])
def resend_reset_otp():

    data = request.get_json() or {}
    email = data.get("email", "").strip().lower()

    if not email:
        return jsonify({
            "message": "Email is required"
        }), 400

    connection = get_db_connection()
    cursor = connection.cursor(dictionary=True)

    try:
        # Find the registered and verified account.
        cursor.execute(
            """
            SELECT id, full_name, email_verified, status
            FROM users
            WHERE email = %s
            """,
            (email,)
        )

        user = cursor.fetchone()

        if (
            not user
            or not user["email_verified"]
            or user["status"] != "active"
        ):
            return jsonify({
                "message": "Unable to process this request."
            }), 400

        # Check the existing password reset request.
        cursor.execute(
            """
            SELECT created_at, verified_at
            FROM password_resets
            WHERE user_id = %s
            """,
            (user["id"],)
        )

        previous_reset = cursor.fetchone()

        if not previous_reset:
            return jsonify({
                "message": "Please start the password reset process again."
            }), 400

        if previous_reset["verified_at"]:
            return jsonify({
                "message": "OTP is already verified. Please set your new password."
            }), 400

        # Enforce a 60-second resend cooldown.
        elapsed = (
            datetime.now() - previous_reset["created_at"]
        ).total_seconds()

        if elapsed < 60:
            remaining = max(1, 60 - int(elapsed))

            return jsonify({
                "message": f"Please wait {remaining} seconds before requesting another OTP."
            }), 429

        # Generate a new six-digit OTP.
        otp = f"{secrets.randbelow(1000000):06d}"
        otp_hash = generate_password_hash(otp)

        # Replace the previous OTP and reset the attempt count.
        cursor.execute(
            """
            UPDATE password_resets
            SET otp_hash = %s,
                expires_at = %s,
                attempts = 0,
                verified_at = NULL,
                reset_token_hash = NULL,
                reset_token_expires_at = NULL,
                created_at = CURRENT_TIMESTAMP
            WHERE user_id = %s
            """,
            (
                otp_hash,
                datetime.now() + timedelta(minutes=10),
                user["id"]
            )
        )

        connection.commit()

        # Send the new OTP to the registered email.
        try:
            send_verification_email(
                email,
                user["full_name"],
                otp
            )

        except Exception as email_error:
            print("Password reset resend email error:", email_error)

            cursor.execute(
                "DELETE FROM password_resets WHERE user_id = %s",
                (user["id"],)
            )
            connection.commit()

            return jsonify({
                "message": "Unable to send OTP. Please start again."
            }), 502

        return jsonify({
            "message": "A new password reset OTP has been sent."
        }), 200

    except Exception as error:
        connection.rollback()
        print("Resend password reset OTP error:", error)

        return jsonify({
            "message": "Unable to resend OTP."
        }), 500

    finally:
        cursor.close()
        connection.close()


# --------------------------------------------------
# VERIFY PASSWORD RESET OTP
# --------------------------------------------------
@auth.route("/verify-reset-otp", methods=["POST"])
def verify_reset_otp():

    data = request.get_json() or {}

    email = data.get("email", "").strip().lower()
    otp = data.get("otp", "").strip()

    if not email or not otp:
        return jsonify({
            "message": "Email and OTP are required"
        }), 400

    if not re.fullmatch(r"[0-9]{6}", otp):
        return jsonify({
            "message": "Enter a valid six-digit OTP"
        }), 400

    connection = get_db_connection()
    cursor = connection.cursor(dictionary=True)

    try:
        cursor.execute(
            """
            SELECT
                pr.user_id,
                pr.otp_hash,
                pr.expires_at,
                pr.attempts,
                pr.verified_at
            FROM password_resets pr
            JOIN users u ON u.id = pr.user_id
            WHERE u.email = %s
            FOR UPDATE
            """,
            (email,)
        )

        reset = cursor.fetchone()

        if not reset:
            return jsonify({
                "message": "Reset request not found. Please request a new OTP."
            }), 404

        if reset["attempts"] >= 5:
            return jsonify({
                "message": "Too many incorrect attempts. Request a new OTP."
            }), 429

        if datetime.now() > reset["expires_at"]:
            cursor.execute(
                "DELETE FROM password_resets WHERE user_id = %s",
                (reset["user_id"],)
            )
            connection.commit()

            return jsonify({
                "message": "OTP expired. Please request a new OTP."
            }), 400

        if not check_password_hash(reset["otp_hash"], otp):
            cursor.execute(
                """
                UPDATE password_resets
                SET attempts = attempts + 1
                WHERE user_id = %s
                """,
                (reset["user_id"],)
            )
            connection.commit()

            return jsonify({
                "message": "Incorrect OTP"
            }), 400

        # OTP verified. Allow password reset for 10 minutes.
        cursor.execute(
            """
            UPDATE password_resets
            SET verified_at = %s
            WHERE user_id = %s
            """,
            (datetime.now(), reset["user_id"])
        )

        connection.commit()

        return jsonify({
            "message": "OTP verified successfully. Set your new password."
        }), 200

    except Exception as error:
        connection.rollback()
        print("Reset OTP verification error:", error)

        return jsonify({
            "message": "OTP verification failed"
        }), 500

    finally:
        cursor.close()
        connection.close()


# --------------------------------------------------
# RESET PASSWORD
# --------------------------------------------------
@auth.route("/reset-password", methods=["POST"])
def reset_password():

    data = request.get_json() or {}

    email = data.get("email", "").strip().lower()
    new_password = data.get("new_password", "")
    confirm_password = data.get("confirm_password", "")

    if not email or not new_password or not confirm_password:
        return jsonify({
            "message": "All fields are required"
        }), 400

    if len(new_password) < 8:
        return jsonify({
            "message": "Password must contain at least 8 characters"
        }), 400

    if new_password != confirm_password:
        return jsonify({
            "message": "Passwords do not match"
        }), 400

    connection = get_db_connection()
    cursor = connection.cursor(dictionary=True)

    try:
        cursor.execute(
            """
            SELECT
                u.id,
                u.password_hash,
                pr.verified_at
            FROM users u
            JOIN password_resets pr ON pr.user_id = u.id
            WHERE u.email = %s
            FOR UPDATE
            """,
            (email,)
        )

        reset = cursor.fetchone()

        if not reset or not reset["verified_at"]:
            return jsonify({
                "message": "Please verify your OTP first."
            }), 403

        # The verified OTP is valid for 10 minutes.
        if datetime.now() > reset["verified_at"] + timedelta(minutes=10):
            cursor.execute(
                "DELETE FROM password_resets WHERE user_id = %s",
                (reset["id"],)
            )
            connection.commit()

            return jsonify({
                "message": "Password reset session expired. Please request a new OTP."
            }), 400

        # Prevent the user from reusing their current password.
        if check_password_hash(reset["password_hash"], new_password):
            return jsonify({
                "message": "Please set a new password."
            }), 400

        new_password_hash = generate_password_hash(new_password)

        cursor.execute(
            """
            UPDATE users
            SET password_hash = %s,
                updated_at = CURRENT_TIMESTAMP
            WHERE id = %s
            """,
            (new_password_hash, reset["id"])
        )

        # Delete the reset record after successful password change.
        cursor.execute(
            "DELETE FROM password_resets WHERE user_id = %s",
            (reset["id"],)
        )

        connection.commit()

        return jsonify({
            "message": "Password reset successful. Please log in with your new password."
        }), 200

    except Exception as error:
        connection.rollback()
        print("Password reset error:", error)

        return jsonify({
            "message": "Unable to reset password"
        }), 500

    finally:
        cursor.close()
        connection.close()

# --------------------------------------------------
# USER LOGIN
# --------------------------------------------------
@auth.route("/login", methods=["POST"])
def login():

    data = request.get_json() or {}

    email = data.get("email", "").strip().lower()
    password = data.get("password", "")

    if not email or not password:
        return jsonify({
            "message": "Email and password are required"
        }), 400

    connection = get_db_connection()
    cursor = connection.cursor(dictionary=True)

    try:
        cursor.execute(
            """
            SELECT
                id,
                full_name,
                email,
                password_hash,
                role,
                status,
                email_verified
            FROM users
            WHERE email = %s
            """,
            (email,)
        )

        user = cursor.fetchone()

        if not user or not check_password_hash(
            user["password_hash"], password
        ):
            return jsonify({
                "message": "Invalid email or password"
            }), 401

        # Block login until email verification is complete.
        if not user["email_verified"]:
            return jsonify({
                "message": "Please verify your email before logging in.",
                "verification_required": True,
                "email": email
            }), 403

        if user["status"] != "active":
            return jsonify({
                "message": "Account is not active"
            }), 403

        session.clear()
        session["user_id"] = user["id"]

        return jsonify({
            "message": "Login successful",
            "user": {
                "id": user["id"],
                "full_name": user["full_name"],
                "email": user["email"],
                "role": user["role"]
            }
        })

    finally:
        cursor.close()
        connection.close()


# --------------------------------------------------
# GET LOGGED-IN USER PROFILE
# --------------------------------------------------
@auth.route("/me", methods=["GET"])
def current_user():

    user_id = session.get("user_id")

    if not user_id:
        return jsonify({
            "message": "Not logged in"
        }), 401

    connection = get_db_connection()
    cursor = connection.cursor(dictionary=True)

    try:
        cursor.execute(
            """
            SELECT
                id, full_name, email, role, status, phone, address
            FROM users
            WHERE id = %s
            """,
            (user_id,)
        )

        user = cursor.fetchone()

        if not user or user["status"] != "active":
            session.clear()

            return jsonify({
                "message": "Account unavailable"
            }), 401

        return jsonify({
            "user": user
        })

    finally:
        cursor.close()
        connection.close()


# --------------------------------------------------
# UPDATE LOGGED-IN USER PROFILE
# --------------------------------------------------
@auth.route("/profile", methods=["PUT"])
def update_profile():

    user_id = session.get("user_id")

    if not user_id:
        return jsonify({
            "message": "Please log in first"
        }), 401

    data = request.get_json() or {}

    full_name = data.get("full_name", "").strip()
    phone = data.get("phone", "").strip()
    address = data.get("address", "").strip()

    if not full_name:
        return jsonify({
            "message": "Full name is required"
        }), 400

    if len(full_name) > 100:
        return jsonify({
            "message": "Full name is too long"
        }), 400

    if len(phone) > 20:
        return jsonify({
            "message": "Phone number is too long"
        }), 400

    if phone and not validate_phone(phone):
        return jsonify({
            "message": "Enter a valid phone number"
        }), 400

    connection = get_db_connection()
    cursor = connection.cursor(dictionary=True)

    try:
        cursor.execute(
            """
            UPDATE users
            SET full_name = %s,
                phone = %s,
                address = %s
            WHERE id = %s AND status = 'active'
            """,
            (full_name, phone or None, address or None, user_id)
        )

        if cursor.rowcount == 0:
            cursor.execute(
                """
                SELECT id
                FROM users
                WHERE id = %s AND status = 'active'
                """,
                (user_id,)
            )

            if not cursor.fetchone():
                session.clear()

                return jsonify({
                    "message": "Account unavailable"
                }), 401

        connection.commit()

        cursor.execute(
            """
            SELECT
                id, full_name, email, role, status, phone, address
            FROM users
            WHERE id = %s
            """,
            (user_id,)
        )

        updated_user = cursor.fetchone()

        return jsonify({
            "message": "Profile updated successfully",
            "user": updated_user
        })

    except Exception as error:
        connection.rollback()
        print("Profile update error:", error)

        return jsonify({
            "message": "Profile update failed"
        }), 500

    finally:
        cursor.close()
        connection.close()


# --------------------------------------------------
# USER LOGOUT
# --------------------------------------------------
@auth.route("/logout", methods=["POST"])
def logout():

    session.clear()

    return jsonify({
        "message": "Logout successful"
    })
