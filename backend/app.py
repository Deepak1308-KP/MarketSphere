
import os
from flask import Flask, jsonify, request
from flask_cors import CORS
from dotenv import load_dotenv

from db import get_db_connection
from auth import auth
from decorators import role_required
from seller import seller
from products import products_bp
from orders import orders_bp

import smtplib
from email.message import EmailMessage



# Load environment variables from backend/.env.
load_dotenv()

app = Flask(__name__)

# Gmail SMTP configuration for email verification.
app.config["MAIL_SERVER"] = os.getenv(
    "MAIL_SERVER", "smtp.gmail.com"
)
app.config["MAIL_PORT"] = int(
    os.getenv("MAIL_PORT", "587")
)
app.config["MAIL_USE_TLS"] = True
app.config["MAIL_USERNAME"] = os.getenv("MAIL_USERNAME")
app.config["MAIL_PASSWORD"] = os.getenv("MAIL_PASSWORD")
app.config["MAIL_DEFAULT_SENDER"] = os.getenv(
    "MAIL_DEFAULT_SENDER"
)



# Admin email address that receives contact messages.
ADMIN_EMAIL = os.getenv(
    "ADMIN_EMAIL",
    app.config["MAIL_USERNAME"]
)

# Limit incoming request size to 5 MB.
app.config["MAX_CONTENT_LENGTH"] = 5 * 1024 * 1024



# Configure Flask session security.
app.secret_key = os.getenv("FLASK_SECRET_KEY")

app.config["SESSION_COOKIE_HTTPONLY"] = True
app.config["SESSION_COOKIE_SAMESITE"] = "Lax"
app.config["SESSION_COOKIE_SECURE"] = (
    os.getenv("SESSION_COOKIE_SECURE", "false").lower() == "true"
)

# Allow the React frontend to communicate with Flask.
CORS(
    app,
    supports_credentials=True,
    origins=[
        "http://localhost:5173",
        "https://market-sphere-psi.vercel.app",
        "https://market-sphere-hby6vwrko-deepak-k-p.vercel.app"
    ]
)

# Register existing application blueprints.
app.register_blueprint(auth)
app.register_blueprint(seller)
app.register_blueprint(products_bp)
app.register_blueprint(orders_bp)


@app.route("/")
def home():
    return jsonify({
        "message": "MarketSphere Backend is running!"
    })


# Check MySQL database connection.
@app.route("/api/health")
def database_test():
    try:
        connection = get_db_connection()
        cursor = connection.cursor()

        cursor.execute("SELECT DATABASE()")
        database = cursor.fetchone()

        cursor.close()
        connection.close()

        return jsonify({
            "status": "success",
            "message": "MySQL connected successfully!",
            "database": database[0]
        })

    except Exception as error:
        return jsonify({
            "status": "error",
            "message": str(error)
        }), 500


# Buyer dashboard welcome endpoint.
@app.route("/api/buyer/dashboard")
@role_required("buyer")
def buyer_dashboard():
    return jsonify({
        "message": "Welcome to Buyer Dashboard"
    })


# Admin dashboard with real marketplace statistics.
@app.route("/api/admin/dashboard")
@role_required("admin")
def admin_dashboard():

    connection = None
    cursor = None

    try:
        connection = get_db_connection()
        cursor = connection.cursor()

        # ------------------------------------------
        # 1. Get user statistics.
        # ------------------------------------------
        cursor.execute("""
            SELECT
                COUNT(*),
                SUM(role = 'buyer'),
                SUM(role = 'seller'),
                SUM(role = 'admin'),
                SUM(status = 'blocked')
            FROM users
        """)

        user_data = cursor.fetchone()

        # ------------------------------------------
        # 2. Get product statistics.
        # ------------------------------------------
        cursor.execute("""
            SELECT
                COUNT(*),
                SUM(status = 'approved'),
                SUM(status = 'pending'),
                SUM(status = 'rejected'),
                SUM(status = 'draft'),
                SUM(stock_quantity = 0)
            FROM products
        """)

        product_data = cursor.fetchone()

        # ------------------------------------------
        # 3. Get order statistics.
        # ------------------------------------------
        cursor.execute("""
            SELECT
                COUNT(*),
                SUM(status = 'pending'),
                SUM(status = 'processing'),
                SUM(status = 'shipped'),
                SUM(status = 'delivered'),
                SUM(status = 'cancelled')
            FROM orders
        """)

        order_data = cursor.fetchone()

        # ------------------------------------------
        # 4. Get successful payment and revenue data.
        # ------------------------------------------
        cursor.execute("""
            SELECT
                COUNT(DISTINCT CASE
                    WHEN payment_status = 'successful'
                    THEN order_id
                END),
                COALESCE(SUM(
                    CASE
                        WHEN payment_status = 'successful'
                        THEN amount
                        ELSE 0
                    END
                ), 0)
            FROM payments
        """)

        payment_data = cursor.fetchone()

        # ------------------------------------------
        # 5. Get category count.
        # ------------------------------------------
        cursor.execute("""
            SELECT COUNT(*)
            FROM categories
        """)

        category_data = cursor.fetchone()

        # ------------------------------------------
        # 6. Get the latest pending products.
        # ------------------------------------------
        cursor.execute("""
            SELECT
                p.id,
                p.name,
                p.price,
                p.stock_quantity,
                p.created_at,
                c.name,
                u.full_name,
                sp.store_name
            FROM products p
            LEFT JOIN categories c
                ON p.category_id = c.id
            LEFT JOIN seller_profiles sp
                ON p.seller_id = sp.id
            LEFT JOIN users u
                ON sp.user_id = u.id
            WHERE p.status = 'pending'
            ORDER BY p.created_at DESC
            LIMIT 5
        """)

        pending_rows = cursor.fetchall()

        pending_products = []

        for row in pending_rows:
            pending_products.append({
                "id": row[0],
                "name": row[1],
                "price": float(row[2] or 0),
                "stock_quantity": row[3],
                "created_at": row[4],
                "category_name": row[5],
                "seller_name": row[6],
                "store_name": row[7]
            })

        # ------------------------------------------
        # 7. Get the latest marketplace orders.
        # ------------------------------------------
        cursor.execute("""
            SELECT
                o.id,
                o.order_number,
                u.full_name,
                o.total_amount,
                o.status,
                o.created_at,
                COALESCE(
                    (
                        SELECT p.payment_status
                        FROM payments p
                        WHERE p.order_id = o.id
                        ORDER BY p.created_at DESC
                        LIMIT 1
                    ),
                    'unpaid'
                )
            FROM orders o
            LEFT JOIN users u
                ON o.user_id = u.id
            ORDER BY o.created_at DESC
            LIMIT 5
        """)

        order_rows = cursor.fetchall()

        recent_orders = []

        for row in order_rows:
            recent_orders.append({
                "id": row[0],
                "order_number": row[1],
                "buyer_name": row[2],
                "total_amount": float(row[3] or 0),
                "status": row[4],
                "created_at": row[5],
                "payment_status": row[6]
            })

        # ------------------------------------------
        # 8. Return dashboard information.
        # ------------------------------------------
        return jsonify({
            "message": "Admin dashboard loaded successfully",

            "statistics": {
                "total_users": user_data[0] or 0,
                "total_buyers": user_data[1] or 0,
                "total_sellers": user_data[2] or 0,
                "total_admins": user_data[3] or 0,
                "blocked_users": user_data[4] or 0,

                "total_products": product_data[0] or 0,
                "approved_products": product_data[1] or 0,
                "pending_products": product_data[2] or 0,
                "rejected_products": product_data[3] or 0,
                "draft_products": product_data[4] or 0,
                "out_of_stock_products": product_data[5] or 0,

                "total_orders": order_data[0] or 0,
                "pending_orders": order_data[1] or 0,
                "processing_orders": order_data[2] or 0,
                "shipped_orders": order_data[3] or 0,
                "delivered_orders": order_data[4] or 0,
                "cancelled_orders": order_data[5] or 0,

                "successful_payments": payment_data[0] or 0,
                "total_revenue": float(payment_data[1] or 0),

                "total_categories": category_data[0] or 0
            },

            "pending_products": pending_products,
            "recent_orders": recent_orders
        })

    except Exception as error:
        print("Admin dashboard error:", error)

        return jsonify({
            "message": "Unable to load admin dashboard"
        }), 500

    finally:
        if cursor:
            cursor.close()

        if connection:
            connection.close()


# ------------------------------------------
# ADMIN USER MANAGEMENT
# ------------------------------------------

# 1. Get all marketplace users.
@app.route("/api/admin/users", methods=["GET"])
@role_required("admin")
def get_admin_users():

    connection = None
    cursor = None

    try:
        connection = get_db_connection()
        cursor = connection.cursor()

        # Fetch buyers and sellers with their store information.
        cursor.execute("""
            SELECT
                u.id,
                u.full_name,
                u.email,
                u.role,
                u.status,
                u.created_at,
                sp.store_name
            FROM users u
            LEFT JOIN seller_profiles sp
                ON u.id = sp.user_id
            WHERE u.role IN ('buyer', 'seller')
            ORDER BY u.created_at DESC
        """)

        rows = cursor.fetchall()

        users = []

        for row in rows:
            users.append({
                "id": row[0],
                "full_name": row[1],
                "email": row[2],
                "role": row[3],
                "status": row[4],
                "created_at": row[5],
                "store_name": row[6]
            })

        return jsonify({
            "message": "Users loaded successfully",
            "users": users
        })

    except Exception as error:
        print("Admin users error:", error)

        return jsonify({
            "message": "Unable to load users"
        }), 500

    finally:
        if cursor:
            cursor.close()

        if connection:
            connection.close()


# 2. Block or unblock a buyer or seller.
@app.route(
    "/api/admin/users/<int:user_id>/status",
    methods=["PATCH"]
)
@role_required("admin")
def update_user_status(user_id):

    connection = None
    cursor = None

    try:
        data = request.get_json() or {}
        new_status = data.get("status")

        # Accept only valid account statuses.
        if new_status not in ["active", "blocked"]:
            return jsonify({
                "message": "Status must be active or blocked"
            }), 400

        connection = get_db_connection()
        cursor = connection.cursor()
        
        
        

        # Only buyer and seller accounts can be managed here.
        cursor.execute("""
            SELECT role
            FROM users
            WHERE id = %s
        """, (user_id,))

        user = cursor.fetchone()

        if not user:
            return jsonify({
                "message": "User not found"
            }), 404

        if user[0] not in ["buyer", "seller"]:
            return jsonify({
                "message": "Admin accounts cannot be modified here"
            }), 403

        # Update the selected user's account status.
        cursor.execute("""
            UPDATE users
            SET status = %s,
                updated_at = CURRENT_TIMESTAMP
            WHERE id = %s
        """, (new_status, user_id))

        connection.commit()

        return jsonify({
            "message": f"User account {new_status} successfully",
            "user_id": user_id,
            "status": new_status
        }), 200

    except Exception as error:
        if connection:
            connection.rollback()

        print("Update user status error:", error)

        return jsonify({
            "message": "Unable to update user status"
        }), 500

    finally:
        if cursor:
            cursor.close()

        if connection:
            connection.close()



# ------------------------------------------
# ADMIN CONTACT MESSAGE MANAGEMENT
# ------------------------------------------

# 1. Get all contact messages submitted by buyers and sellers.
@app.route("/api/admin/contact-messages", methods=["GET"])
@role_required("admin")
def get_admin_contact_messages():

    connection = None
    cursor = None

    try:
        connection = get_db_connection()
        cursor = connection.cursor()

        # Fetch all contact messages, newest first.
        cursor.execute("""
            SELECT
                id,
                full_name,
                email,
                user_type,
                subject,
                message,
                status,
                created_at
            FROM contact_messages
            ORDER BY created_at DESC
        """)

        rows = cursor.fetchall()

        messages = []

        for row in rows:
            messages.append({
                "id": row[0],
                "full_name": row[1],
                "email": row[2],
                "user_type": row[3],
                "subject": row[4],
                "message": row[5],
                "status": row[6],
                "created_at": row[7]
            })

        return jsonify({
            "message": "Contact messages loaded successfully",
            "messages": messages
        }), 200

    except Exception as error:
        print("Admin contact messages error:", error)

        return jsonify({
            "message": "Unable to load contact messages"
        }), 500

    finally:
        if cursor:
            cursor.close()

        if connection:
            connection.close()


# 2. Update a contact message status.
@app.route(
    "/api/admin/contact-messages/<int:message_id>/status",
    methods=["PATCH"]
)
@role_required("admin")
def update_contact_message_status(message_id):

    connection = None
    cursor = None

    try:
        data = request.get_json() or {}
        new_status = data.get("status")

        # Accept only supported message statuses.
        if new_status not in ["new", "read", "replied"]:
            return jsonify({
                "message": "Status must be new, read or replied"
            }), 400

        connection = get_db_connection()
        cursor = connection.cursor()

        # Check whether the contact message exists.
        cursor.execute("""
            SELECT id
            FROM contact_messages
            WHERE id = %s
        """, (message_id,))

        message = cursor.fetchone()

        if not message:
            return jsonify({
                "message": "Contact message not found"
            }), 404

        # Update the message status.
        cursor.execute("""
            UPDATE contact_messages
            SET status = %s
            WHERE id = %s
        """, (new_status, message_id))

        connection.commit()

        return jsonify({
            "message": "Contact message status updated successfully",
            "message_id": message_id,
            "status": new_status
        }), 200

    except Exception as error:
        if connection:
            connection.rollback()

        print("Update contact message status error:", error)

        return jsonify({
            "message": "Unable to update contact message status"
        }), 500

    finally:
        if cursor:
            cursor.close()

        if connection:
            connection.close()



# ------------------------------------------
# CONTACT US - BUYER AND SELLER MESSAGES
# ------------------------------------------

@app.route("/api/contact", methods=["POST"])
def submit_contact_message():

    connection = None
    cursor = None

    try:
        data = request.get_json() or {}

        # Get and clean the submitted form fields.
        full_name = str(data.get("full_name", "")).strip()
        email = str(data.get("email", "")).strip().lower()
        user_type = str(data.get("user_type", "")).strip().lower()
        subject = str(data.get("subject", "")).strip()
        message = str(data.get("message", "")).strip()

        # Validate required fields.
        if not all([full_name, email, user_type, subject, message]):
            return jsonify({
                "message": "Please fill in all required fields."
            }), 400

        # Validate field lengths and basic email format.
        if len(full_name) > 150:
            return jsonify({"message": "Name is too long."}), 400

        if len(email) > 255 or "@" not in email:
            return jsonify({"message": "Enter a valid email address."}), 400

        if user_type not in ["buyer", "seller"]:
            return jsonify({"message": "Invalid user type."}), 400

        if len(subject) > 255:
            return jsonify({"message": "Subject is too long."}), 400

        if len(message) > 5000:
            return jsonify({"message": "Message cannot exceed 5000 characters."}), 400

        # Save the message in MySQL.
        connection = get_db_connection()
        cursor = connection.cursor()

        cursor.execute("""
            INSERT INTO contact_messages
            (full_name, email, user_type, subject, message)
            VALUES (%s, %s, %s, %s, %s)
        """, (
            full_name,
            email,
            user_type,
            subject,
            message
        ))

        message_id = cursor.lastrowid
        connection.commit()

        # Prepare an email notification for the Admin.
        email_sent = False

        try:
            mail = EmailMessage()

            mail["Subject"] = f"MarketSphere Contact Query: {subject}"
            mail["From"] = app.config["MAIL_DEFAULT_SENDER"]
            mail["To"] = ADMIN_EMAIL
            mail["Reply-To"] = email

            mail.set_content(f"""
A new message has been received through MarketSphere.

Message ID: {message_id}

Sender Name: {full_name}
Sender Email: {email}
User Type: {user_type.upper()}

Subject: {subject}

Message:
{message}
""")

            # Send the email using the existing Gmail SMTP settings.
            with smtplib.SMTP(
                app.config["MAIL_SERVER"],
                app.config["MAIL_PORT"]
            ) as server:

                server.starttls()
                server.login(
                    app.config["MAIL_USERNAME"],
                    app.config["MAIL_PASSWORD"]
                )

                server.send_message(mail)

            email_sent = True

        except Exception as mail_error:
            print("Contact email error:", mail_error)

        # The message remains saved even if email delivery fails.
        return jsonify({
            "message": (
                "Your message was sent successfully."
                if email_sent
                else "Your message was saved, but the email notification could not be sent."
            ),
            "message_id": message_id,
            "email_sent": email_sent
        }), 201

    except Exception as error:
        if connection:
            connection.rollback()

        print("Contact message error:", error)

        return jsonify({
            "message": "Unable to submit your message. Please try again."
        }), 500

    finally:
        if cursor:
            cursor.close()

        if connection:
            connection.close()

# ===============================================================================

# Configure Flask session security before starting the application.
import os

app.config["SECRET_KEY"] = os.environ.get("SECRET_KEY")

# Limit uploaded request size to 5 MB.
app.config["MAX_CONTENT_LENGTH"] = 5 * 1024 * 1024

# Start the local development server.
if __name__ == "__main__":
    app.run(debug=True, port=5000)
