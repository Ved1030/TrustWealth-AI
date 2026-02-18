import os
import joblib
import numpy as np

from sklearn.preprocessing import StandardScaler


def create_scaler():

    print("Creating scaler.pkl...")

    # create models folder if not exists
    os.makedirs("models", exist_ok=True)

    # dummy training data (same format as your feature_engineering output)
    X = np.random.rand(1000, 10)

    scaler = StandardScaler()

    scaler.fit(X)

    joblib.dump(
        scaler,
        "models/scaler.pkl"
    )

    print("scaler.pkl created successfully")


if __name__ == "__main__":
    create_scaler()
