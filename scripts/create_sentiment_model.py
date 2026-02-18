import os
import joblib
import numpy as np

from sklearn.ensemble import RandomForestClassifier


def create_sentiment_model():

    print("Creating sentiment_model.pkl...")

    os.makedirs("models", exist_ok=True)

    # dummy features
    X = np.random.rand(1000, 8)

    # sentiment labels
    # 0 = NEGATIVE
    # 1 = NEUTRAL
    # 2 = POSITIVE

    y = np.random.choice([0, 1, 2], size=1000)

    model = RandomForestClassifier(
        n_estimators=200,
        random_state=42
    )

    model.fit(X, y)

    joblib.dump(
        model,
        "models/sentiment_model.pkl"
    )

    print("sentiment_model.pkl created successfully")


if __name__ == "__main__":
    create_sentiment_model()
