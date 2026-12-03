
import os
import mysql.connector
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

# Find the CA certificate inside the backend folder
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
CA_CERT_PATH = os.path.join(BASE_DIR, "tidb-ca.pem")


def get_db_connection():
    # Read database settings
    db_host = os.getenv("DB_HOST")

    # Enable secure TLS verification for TiDB Cloud
    connection_settings = {
        "host": db_host,
        "port": int(os.getenv("DB_PORT", 4000)),
        "user": os.getenv("DB_USER"),
        "password": os.getenv("DB_PASSWORD"),
        "database": os.getenv("DB_NAME"),
        "connection_timeout": 15
    }

    # Use the CA certificate when connecting to TiDB
    if db_host and "tidbcloud.com" in db_host:
        if not os.path.exists(CA_CERT_PATH):
            raise FileNotFoundError(
                f"TiDB CA certificate not found: {CA_CERT_PATH}"
            )

        connection_settings.update({
            "ssl_ca": CA_CERT_PATH,
            "ssl_verify_cert": True,
            "ssl_verify_identity": True
        })

    # Establish the database connection
    connection = mysql.connector.connect(**connection_settings)

    return connection
