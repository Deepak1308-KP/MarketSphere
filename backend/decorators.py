
from functools import wraps
from flask import session, jsonify
from db import get_db_connection


def role_required(*allowed_roles):

    def decorator(function):

        @wraps(function)
        def wrapper(*args, **kwargs):

            user_id = session.get("user_id")

            if not user_id:
                return jsonify({
                    "message": "Please log in first"
                }), 401

            connection = get_db_connection()
            cursor = connection.cursor(dictionary=True)

            try:
                cursor.execute(
                    """
                    SELECT id, full_name, email, role, status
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

                if user["role"] not in allowed_roles:
                    return jsonify({
                        "message": "You do not have permission"
                    }), 403

                return function(*args, **kwargs)

            finally:
                cursor.close()
                connection.close()

        return wrapper

    return decorator
