import logging
import os
import errno
from logging.handlers import RotatingFileHandler
from pathlib import Path

from backend.config import config


class SafeRotatingFileHandler(RotatingFileHandler):
    def doRollover(self):
        try:
            super().doRollover()
        except (OSError, PermissionError) as e:
            if getattr(e, "winerror", None) == 32:
                pass
            else:
                raise


class LoggerManager:

    _loggers = {}

    @staticmethod
    def get_logger(name: str) -> logging.Logger:

        if name in LoggerManager._loggers:
            return LoggerManager._loggers[name]

        logger = logging.getLogger(name)

        if logger.handlers:
            return logger

        logger.setLevel(LoggerManager._get_log_level())

        formatter = logging.Formatter(
            "%(asctime)s | %(levelname)s | %(name)s | %(message)s"
        )

        # Console handler
        console_handler = logging.StreamHandler()
        console_handler.setFormatter(formatter)

        # File handler
        log_file = config.get_setting("logging.file", "logs/app.log")

        Path("logs").mkdir(exist_ok=True)

        file_handler = SafeRotatingFileHandler(
            log_file,
            maxBytes=5 * 1024 * 1024,
            backupCount=5
        )

        file_handler.setFormatter(formatter)

        logger.addHandler(console_handler)
        logger.addHandler(file_handler)

        LoggerManager._loggers[name] = logger

        return logger

    @staticmethod
    def _get_log_level():

        level_str = config.get_setting("logging.level", "INFO")

        return getattr(logging, level_str.upper(), logging.INFO)
