"""
Model Repository
================

PHASE 5 — Models Loading Layer

Responsibilities:
- Load ML models from /models directory
- Cache models in memory
- Provide access to AI engines
- Prevent repeated disk loading

Models loaded:
- recommendation_model.pkl
- sentiment_model.pkl
- crash_model.pkl
- scaler.pkl
"""

import os
import joblib
from typing import Dict, Any, Optional

from utils.logger import LoggerManager


class ModelRepository:
    """
    Singleton repository for managing ML models
    """

    _instance = None
    _models: Dict[str, Any] = {}
    _loaded = False

    # --------------------------------------------------
    # Singleton initialization
    # --------------------------------------------------

    def __new__(cls):

        if cls._instance is None:

            cls._instance = super(
                ModelRepository,
                cls
            ).__new__(cls)

        return cls._instance

    def __init__(self):

       if hasattr(self, "_initialized"):
            return

       self.logger = LoggerManager.get_logger(
          self.__class__.__name__
        )

       BASE_DIR = os.path.dirname(
            os.path.dirname(
                os.path.dirname(
                   os.path.abspath(__file__)
                )
            )
       )

       self.models_dir = os.path.join(
           BASE_DIR,
          "models"
        )

       self._initialized = True

       self.logger.info(
         f"ModelRepository initialized | models_dir={self.models_dir}"
       )


    # --------------------------------------------------
    # Load all models
    # --------------------------------------------------

    def load_models(self) -> None:

        if ModelRepository._loaded:

            self.logger.info(
                "Models already loaded (cached)"
            )

            return

        self.logger.info(
            "Loading ML models..."
        )

        model_files = {

            "recommendation_model":
                "recommendation_model.pkl",

            "sentiment_model":
                "sentiment_model.pkl",

            "crash_model":
                "crash_model.pkl",

            "scaler":
                "scaler.pkl"

        }

        for model_name, file_name in model_files.items():

            self._load_single_model(
                model_name,
                file_name
            )

        ModelRepository._loaded = True

        self.logger.info(
            "All models loaded successfully"
        )

    # --------------------------------------------------
    # Load individual model
    # --------------------------------------------------

    def _load_single_model(
        self,
        model_name: str,
        file_name: str
    ) -> None:

        file_path = os.path.join(
            self.models_dir,
            file_name
        )

        try:

            if not os.path.exists(file_path):

                self.logger.warning(
                    f"Model file not found: {file_name}"
                )

                ModelRepository._models[model_name] = None

                return

            model = joblib.load(file_path)

            ModelRepository._models[model_name] = model

            self.logger.info(
                f"Loaded model: {model_name}"
            )

        except Exception as e:

            self.logger.error(
                f"Failed to load {model_name}: {str(e)}"
            )

            ModelRepository._models[model_name] = None

    # --------------------------------------------------
    # Get model
    # --------------------------------------------------

    def get_model(
        self,
        model_name: str
    ) -> Optional[Any]:

        if not ModelRepository._loaded:

            self.load_models()

        model = ModelRepository._models.get(
            model_name
        )

        if model is None:

            self.logger.warning(
                f"Model not available: {model_name}"
            )

        return model

    # --------------------------------------------------
    # Get all model statuses
    # --------------------------------------------------

    def get_models_status(self) -> Dict[str, bool]:

        if not ModelRepository._loaded:

            self.load_models()

        return {

            name: model is not None

            for name, model in
            ModelRepository._models.items()

        }

    # --------------------------------------------------
    # Reload models manually
    # --------------------------------------------------

    def reload_models(self) -> None:

        self.logger.info(
            "Reloading all models..."
        )

        ModelRepository._models.clear()

        ModelRepository._loaded = False

        self.load_models()
