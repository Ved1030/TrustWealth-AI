import sys
import os

sys.path.append(
    os.path.abspath(
        os.path.join(
            os.path.dirname(__file__),
            ".."
        )
    )
)

from backend.repositories.model_repository import ModelRepository


repo = ModelRepository()

repo.load_models()

print("\nModel Status:\n")

print(repo.get_models_status())


model = repo.get_model("recommendation_model")

print("\nRecommendation Model Loaded:",
      model is not None)
