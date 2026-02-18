import sys
import os

sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from backend.config import config
print("App Name:", config.get_setting("app.name"))

print("Database URL:", config.get_setting("database.url"))

print("Recommendation Model:",
      config.get_model_config("models.recommendation.path"))

print("News API Key:",
      config.get_api_key("news_api"))
