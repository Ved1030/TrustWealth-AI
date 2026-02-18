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


def create_crash_model():

    print("Creating crash_model.pkl...")

    os.makedirs("models", exist_ok=True)

    repo = ModelRepository()
    scaler = repo.get_model("scaler")

    if scaler is None:
        scaler = joblib.load("models/scaler.pkl")

    X = np.random.rand(1000, 10)

    X_scaled = scaler.transform(X)

    # crash labels
    # 0 = SAFE
    # 1 = CRASH RISK

    y = np.random.choice([0, 1], size=1000)

    model = RandomForestClassifier(
        n_estimators=200,
        random_state=42
    )

    model.fit(X_scaled, y)

    joblib.dump(
        model,
        "models/crash_model.pkl"
    )

    print("crash_model.pkl created successfully")


if __name__ == "__main__":
    create_crash_model()
