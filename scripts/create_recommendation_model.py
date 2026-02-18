import os
import joblib
import numpy as np

import sys

# Add project root to Python path
sys.path.append(
    os.path.abspath(
        os.path.join(
            os.path.dirname(__file__),
            ".."
        )
    )
)

from sklearn.ensemble import RandomForestClassifier

from backend.repositories.model_repository import ModelRepository



def create_recommendation_model():

    print("Creating recommendation_model.pkl...")

    os.makedirs("models", exist_ok=True)

    # load scaler
    repo = ModelRepository()
    scaler = repo.get_model("scaler")

    if scaler is None:
        scaler = joblib.load("models/scaler.pkl")

    # dummy features
    X = np.random.rand(1000, 10)

    X_scaled = scaler.transform(X)

    # labels:
    # 0 = SELL
    # 1 = HOLD
    # 2 = BUY

    y = np.random.choice([0, 1, 2], size=1000)

    model = RandomForestClassifier(
        n_estimators=200,
        random_state=42
    )

    model.fit(X_scaled, y)

    joblib.dump(
        model,
        "models/recommendation_model.pkl"
    )

    print("recommendation_model.pkl created successfully")


if __name__ == "__main__":
    create_recommendation_model()
