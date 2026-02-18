# backend/config.py

import os
import yaml
from typing import Any, Dict
from pathlib import Path


class ConfigLoader:
    """
    Loads and manages application configuration safely.
    Implements singleton pattern.
    """

    _instance = None

    def __new__(cls):
        if cls._instance is None:
            cls._instance = super(ConfigLoader, cls).__new__(cls)
            cls._instance._initialize()
        return cls._instance

    def _initialize(self):

        base_dir = Path(__file__).resolve().parent.parent

        self.settings = self._load_yaml(
            base_dir / "config" / "settings.yaml"
        )

        self.model_config = self._load_yaml(
            base_dir / "config" / "model_config.yaml"
        )

        self.api_keys = self._load_yaml(
            base_dir / "config" / "api_keys.yaml"
        )

    def _load_yaml(self, file_path: Path) -> Dict[str, Any]:

        if not file_path.exists():
            raise FileNotFoundError(
                f"Config file not found: {file_path}"
            )

        with open(file_path, "r", encoding="utf-8") as file:
            return yaml.safe_load(file)

    # --------------------------
    # Settings access
    # --------------------------

    def get_setting(self, key: str, default=None):

        return self._get_nested(self.settings, key, default)

    def get_model_config(self, key: str, default=None):

        return self._get_nested(self.model_config, key, default)

    def get_api_key(self, service: str):

        return self.api_keys.get(service, {}).get("key")

    # --------------------------
    # Utility
    # --------------------------

    def _get_nested(self, config: Dict, key: str, default=None):

        keys = key.split(".")

        value = config

        for k in keys:

            if isinstance(value, dict) and k in value:
                value = value[k]
            else:
                return default

        return value


# Singleton instance
config = ConfigLoader()
