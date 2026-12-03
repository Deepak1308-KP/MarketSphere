
import getpass
from werkzeug.security import generate_password_hash
from db import get_db_connection

# Section 1: Get admin details from the terminal
print("=== MarketSphere Admin Setup ===")

full_name = input("Enter admin name: ").strip()
email = input("Enter admin email: ").strip().lower()
password = getpass.getpass("Enter admin password: ")

# Section 2: Validate the entered details
if not full_name or not email or not password:
    print("All fields are required.")
    raise SystemExit

if len(password) < 8:
    print("Password must contain at least 8 characters.")
    raise SystemExit

# Section 3: Hash the password before saving it
password_hash = generate_password_hash(password)

# Section 4: Connect to the MarketSphere database
connection = get_db_connection()
cursor = connection.cursor(dictionary=True)

try:
    # Check whether the email is already registered
    cursor.execute(
        "SELECT id FROM users WHERE email = %s",
        (email,)
    )

    existing_user = cursor.fetchone()

    if existing_user:
        print("This email is already registered.")
        raise SystemExit

    # Section 5: Insert the admin account
    cursor.execute(
        """
        INSERT INTO users
        (full_name, email, password_hash, role)
        VALUES (%s, %s, %s, 'admin')
        """,
        (full_name, email, password_hash)
    )

    connection.commit()

    print("Admin account created successfully!")

except Exception as error:
    # Undo database changes if an error occurs
    connection.rollback()
    print("Admin creation failed:", error)

finally:
    # Close database resources
    cursor.close()
    connection.close()
