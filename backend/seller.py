
import re

from flask import Blueprint, request, jsonify, session
from werkzeug.security import generate_password_hash

from db import get_db_connection
from decorators import role_required
from email_service import (
    create_verification_otp,
    send_verification_email
)


# Create the seller API blueprint.
seller = Blueprint("seller", __name__, url_prefix="/api/seller")


# --------------------------------------------------
# VALIDATE PHONE NUMBER
# --------------------------------------------------
def validate_seller_phone(phone):

    cleaned_phone = re.sub(r"[\s\-()]", "", phone)

    return bool(re.fullmatch(r"\+?[0-9]{7,15}", cleaned_phone))


# --------------------------------------------------
# 1. SELLER REGISTRATION
# --------------------------------------------------
@seller.route("/register", methods=["POST"])
def register_seller():

    data = request.get_json() or {}

    full_name = data.get("full_name", "").strip()
    email = data.get("email", "").strip().lower()
    phone = data.get("phone", "").strip()
    password = data.get("password", "")
    store_name = data.get("store_name", "").strip()
    description = data.get("description", "").strip()

    # Validate required fields.
    if not all([full_name, email, phone, password, store_name]):
        return jsonify({
            "message": "All required fields must be filled"
        }), 400

    if len(full_name) > 100 or len(store_name) > 100:
        return jsonify({
            "message": "Name or store name is too long"
        }), 400

    if not re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", email):
        return jsonify({
            "message": "Enter a valid email address"
        }), 400

    if not validate_seller_phone(phone):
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

        # Check whether the store name is already used.
        cursor.execute(
            "SELECT id FROM seller_profiles WHERE store_name = %s",
            (store_name,)
        )

        if cursor.fetchone():
            return jsonify({
                "message": "Store name already exists"
            }), 409

        # Get the default Free seller plan.
        cursor.execute(
            """
            SELECT id
            FROM seller_plans
            WHERE plan_name = 'Free'
            """
        )

        free_plan = cursor.fetchone()

        if not free_plan:
            return jsonify({
                "message": "Free seller plan not configured"
            }), 500

        password_hash = generate_password_hash(password)

        # Create the seller account as unverified.
        cursor.execute(
            """
            INSERT INTO users
                (full_name, email, phone, password_hash,
                 role, email_verified)
            VALUES (%s, %s, %s, %s, 'seller', 0)
            """,
            (full_name, email, phone, password_hash)
        )

        user_id = cursor.lastrowid

        # Create the seller profile.
        cursor.execute(
            """
            INSERT INTO seller_profiles
                (user_id, plan_id, store_name, description)
            VALUES (%s, %s, %s, %s)
            """,
            (user_id, free_plan["id"], store_name, description)
        )

        seller_id = cursor.lastrowid

        # Generate and store the hashed verification OTP.
        otp = create_verification_otp(cursor, user_id)

        # Save account, seller profile and OTP together.
        connection.commit()

        # Send the verification email.
        try:
            send_verification_email(email, full_name, otp)

        except Exception as email_error:
            print("Seller verification email error:", email_error)

            cursor.execute(
                """
                DELETE FROM email_verifications
                WHERE user_id = %s
                """,
                (user_id,)
            )

            connection.commit()

            return jsonify({
                "message": (
                    "Seller account created, but verification email "
                    "could not be sent. Please request a new OTP."
                ),
                "email": email,
                "verification_required": True
            }), 502

        return jsonify({
            "message": (
                "Seller registration successful. "
                "Please verify your email."
            ),
            "seller": {
                "user_id": user_id,
                "seller_id": seller_id,
                "store_name": store_name,
                "plan": "Free",
                "role": "seller"
            },
            "email": email,
            "verification_required": True
        }), 201

    except Exception as error:
        connection.rollback()
        print("Seller registration error:", error)

        return jsonify({
            "message": "Seller registration failed"
        }), 500

    finally:
        cursor.close()
        connection.close()


# --------------------------------------------------
# 2. SELLER PROFILE
# --------------------------------------------------
@seller.route("/profile", methods=["GET"])
@role_required("seller")
def seller_profile():

    user_id = session["user_id"]

    connection = get_db_connection()
    cursor = connection.cursor(dictionary=True)

    try:
        cursor.execute(
            """
            SELECT
                u.full_name,
                u.email,
                s.id AS seller_id,
                s.store_name,
                s.description,
                p.plan_name,
                p.listing_limit
            FROM users u
            JOIN seller_profiles s ON s.user_id = u.id
            JOIN seller_plans p ON p.id = s.plan_id
            WHERE u.id = %s
            """,
            (user_id,)
        )

        profile = cursor.fetchone()

        if not profile:
            return jsonify({
                "message": "Seller profile not found"
            }), 404

        return jsonify({
            "seller": profile
        })

    finally:
        cursor.close()
        connection.close()


# --------------------------------------------------
# 3. SELLER DASHBOARD
# --------------------------------------------------
@seller.route("/dashboard", methods=["GET"])
@role_required("seller")
def seller_dashboard():

    user_id = session["user_id"]

    connection = get_db_connection()
    cursor = connection.cursor(dictionary=True)

    try:
        # Get the logged-in seller's store and plan details.
        cursor.execute(
            """
            SELECT
                s.id AS seller_id,
                s.store_name,
                s.description,
                p.plan_name,
                p.listing_limit
            FROM seller_profiles s
            JOIN seller_plans p ON p.id = s.plan_id
            WHERE s.user_id = %s
            """,
            (user_id,)
        )

        seller_info = cursor.fetchone()

        if not seller_info:
            return jsonify({
                "message": "Seller profile not found"
            }), 404

        seller_id = seller_info["seller_id"]

        # Get product statistics belonging only to this seller.
        cursor.execute(
            """
            SELECT
                COUNT(*) AS total_products,

                SUM(CASE
                    WHEN status = 'approved' THEN 1
                    ELSE 0
                END) AS approved_products,

                SUM(CASE
                    WHEN status = 'pending' THEN 1
                    ELSE 0
                END) AS pending_products,

                SUM(CASE
                    WHEN status = 'rejected' THEN 1
                    ELSE 0
                END) AS rejected_products,

                SUM(CASE
                    WHEN stock_quantity = 0 THEN 1
                    ELSE 0
                END) AS out_of_stock_products

            FROM products
            WHERE seller_id = %s
            """,
            (seller_id,)
        )

        statistics = cursor.fetchone()

        # Convert empty aggregate results into zero values.
        for key in statistics:
            statistics[key] = statistics[key] or 0

        return jsonify({
            "message": "Seller dashboard loaded successfully",
            "seller": seller_info,
            "statistics": statistics
        }), 200

    except Exception as error:
        connection.rollback()
        print("Seller dashboard error:", error)

        return jsonify({
            "message": "Unable to load seller dashboard"
        }), 500

    finally:
        cursor.close()
        connection.close()
