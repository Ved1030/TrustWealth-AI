import sys
import os

sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from utils.logger import LoggerManager

logger = LoggerManager.get_logger("test_logger")

logger.info("Logger working correctly")
logger.warning("This is warning")
logger.error("This is error")
