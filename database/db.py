# database/db.py

import sqlite3
from sqlite3 import Connection
from pathlib import Path

DB_PATH = Path("database/trustwealth.db")


class Database:
    """
    Database connection manager
    """

    def __init__(self, db_path: Path = DB_PATH):
        self.db_path = db_path
        self._create_db_directory()

    def _create_db_directory(self):
        self.db_path.parent.mkdir(parents=True, exist_ok=True)

    def connect(self) -> Connection:
        """
        Create database connection
        """
        conn = sqlite3.connect(self.db_path)
        conn.row_factory = sqlite3.Row
        return conn

    def execute(self, query: str, params: tuple = ()):
        conn = self.connect()
        cursor = conn.cursor()

        cursor.execute(query, params)
        conn.commit()

        conn.close()

    def fetch_one(self, query: str, params: tuple = ()):
        conn = self.connect()
        cursor = conn.cursor()

        cursor.execute(query, params)
        result = cursor.fetchone()

        conn.close()
        return result

    def fetch_all(self, query: str, params: tuple = ()):
        conn = self.connect()
        cursor = conn.cursor()

        cursor.execute(query, params)
        result = cursor.fetchall()

        conn.close()
        return result


# Global instance
db = Database()
