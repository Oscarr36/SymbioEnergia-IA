import os

DATABASE_URI = os.getenv(
    "DATABASE_URI",
    "sqlite:///symbioenergia.db"
)

DB_CONFIG = {
    "SQLALCHEMY_DATABASE_URI": DATABASE_URI,
    "SQLALCHEMY_TRACK_MODIFICATIONS": False,
}
