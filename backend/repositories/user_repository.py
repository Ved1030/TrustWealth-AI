# backend/repositories/user_repository.py

from database.db import db
from database import queries


class UserRepository:
    """
    Handles all user database operations
    """

    def create_user(
        self,
        name: str,
        email: str,
        risk_tolerance: str,
        investment_goal: str
    ) -> None:
        """
        Create new user
        """

        db.execute(
            queries.INSERT_USER,
            (name, email, risk_tolerance, investment_goal)
        )

    def get_user_by_email(self, email: str) -> dict | None:
        """
        Fetch user by email
        """

        result = db.fetch_one(
            queries.GET_USER_BY_EMAIL,
            (email,)
        )

        return dict(result) if result else None

    def get_user_by_id(self, user_id: int) -> dict | None:
        """
        Fetch user by ID
        """

        result = db.fetch_one(
            queries.GET_USER_BY_ID,
            (user_id,)
        )

        return dict(result) if result else None
