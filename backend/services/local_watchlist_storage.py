"""
Local Watchlist Storage — SQLite fallback when Supabase is unavailable.

Provides the same interface as Supabase watchlist operations but backed
by the project's existing SQLite database (database/trustwealth.db).
"""
import logging
import json
import sqlite3
from typing import Optional, Dict, List, Any
from datetime import datetime
from database.db import db

logger = logging.getLogger("LocalWatchlistStorage")


class LocalWatchlistStorage:
    """SQLite-backed watchlist storage for when Supabase is unavailable."""

    def __init__(self):
        self._ensure_table()

    def _ensure_table(self):
        """Create watchlist tables if they don't exist."""
        try:
            db.execute("""
                CREATE TABLE IF NOT EXISTS local_watchlist_items (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    user_id TEXT NOT NULL,
                    symbol TEXT NOT NULL,
                    company_name TEXT DEFAULT '',
                    added_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    UNIQUE(user_id, symbol)
                )
            """)
            db.execute("""
                CREATE TABLE IF NOT EXISTS local_watchlist_activity (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    user_id TEXT NOT NULL,
                    stock_symbol TEXT NOT NULL,
                    activity_type TEXT NOT NULL,
                    metadata TEXT DEFAULT '{}',
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                )
            """)
            db.execute("""
                CREATE INDEX IF NOT EXISTS idx_local_watchlist_user
                ON local_watchlist_items(user_id)
            """)
            logger.info("[LOCAL WATCHLIST] Tables ensured")
        except Exception as e:
            logger.error(f"[LOCAL WATCHLIST] Table creation failed: {e}")

    def get_watchlist(self, user_id: str) -> List[Dict[str, Any]]:
        """Get all watchlist items for a user."""
        try:
            rows = db.fetch_all(
                "SELECT * FROM local_watchlist_items WHERE user_id = ? ORDER BY added_at",
                (user_id,)
            )
            return [dict(r) for r in rows] if rows else []
        except Exception as e:
            logger.error(f"[LOCAL WATCHLIST] Get failed: {e}")
            return []

    def add_watchlist_item(self, user_id: str, symbol: str, company_name: str = "") -> Optional[Dict[str, Any]]:
        """Add a stock to the watchlist."""
        try:
            db.execute(
                "INSERT OR IGNORE INTO local_watchlist_items (user_id, symbol, company_name) VALUES (?, ?, ?)",
                (user_id, symbol.upper(), company_name)
            )
            row = db.fetch_one(
                "SELECT * FROM local_watchlist_items WHERE user_id = ? AND symbol = ?",
                (user_id, symbol.upper())
            )
            return dict(row) if row else None
        except Exception as e:
            logger.error(f"[LOCAL WATCHLIST] Add failed: {e}")
            return None

    def remove_watchlist_item(self, item_id: str) -> bool:
        """Remove a stock from the watchlist by item ID."""
        try:
            db.execute("DELETE FROM local_watchlist_items WHERE id = ?", (item_id,))
            return True
        except Exception as e:
            logger.error(f"[LOCAL WATCHLIST] Remove failed: {e}")
            return False

    def remove_watchlist_item_by_symbol(self, user_id: str, symbol: str) -> bool:
        """Remove a stock from the watchlist by symbol."""
        try:
            db.execute(
                "DELETE FROM local_watchlist_items WHERE user_id = ? AND symbol = ?",
                (user_id, symbol.upper())
            )
            return True
        except Exception as e:
            logger.error(f"[LOCAL WATCHLIST] Remove by symbol failed: {e}")
            return False

    def log_activity(self, user_id: str, symbol: str, activity_type: str, metadata: dict = None) -> bool:
        """Log a watchlist activity."""
        try:
            meta_json = json.dumps(metadata or {})
            db.execute(
                "INSERT INTO local_watchlist_activity (user_id, stock_symbol, activity_type, metadata) VALUES (?, ?, ?, ?)",
                (user_id, symbol.upper(), activity_type, meta_json)
            )
            return True
        except Exception as e:
            logger.error(f"[LOCAL WATCHLIST] Log activity failed: {e}")
            return False


# Singleton
local_watchlist = LocalWatchlistStorage()
