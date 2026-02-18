# backend/repositories/logs_repository.py

from database.db import db
from database import queries


class LogsRepository:
    """
    Handles system logging to database
    """

    def log(
        self,
        level: str,
        message: str
    ) -> None:
        """
        Save log
        """

        db.execute(
            queries.INSERT_LOG,
            (level, message)
        )

    def get_logs(self) -> list:
        """
        Fetch logs
        """

        result = db.fetch_all(
            queries.GET_LOGS
        )

        return [dict(row) for row in result]
