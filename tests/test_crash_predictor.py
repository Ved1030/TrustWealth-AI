import sys
import os

# Allow imports from project root
sys.path.append(
    os.path.abspath(
        os.path.join(
            os.path.dirname(__file__),
            ".."
        )
    )
)

from utils.logger import LoggerManager

from data_layer.stock_fetcher import StockFetcher
from data_layer.data_cleaner import DataCleaner
from data_layer.feature_engineering import FeatureEngineer

from ai_engine.risk_engine import RiskEngine
from ai_engine.regime_detector import RegimeDetector
from ai_engine.crash_predictor import CrashPredictor


# --------------------------------------------------
# Initialize logger
# --------------------------------------------------

logger = LoggerManager.get_logger("CrashPredictorTest")


# --------------------------------------------------
# Initialize components
# --------------------------------------------------

fetcher = StockFetcher()

cleaner = DataCleaner()

engineer = FeatureEngineer()

risk_engine = RiskEngine()

regime_detector = RegimeDetector()

crash_predictor = CrashPredictor()


# --------------------------------------------------
# Test symbol
# --------------------------------------------------

symbol = "RELIANCE.NS"


# --------------------------------------------------
# Fetch data
# --------------------------------------------------

logger.info(f"Fetching stock data for {symbol}")

df = fetcher.fetch_stock_data(symbol)


# --------------------------------------------------
# Clean data
# --------------------------------------------------

logger.info("Cleaning stock data")

cleaned = cleaner.clean_stock_data(df)


# --------------------------------------------------
# Generate features
# --------------------------------------------------

logger.info("Generating features")

features = engineer.generate_features(cleaned)


# --------------------------------------------------
# Risk report
# --------------------------------------------------

logger.info("Analyzing risk")

risk_report = risk_engine.analyze_risk(features)


# --------------------------------------------------
# Regime report
# --------------------------------------------------

logger.info("Detecting regime")

regime_report = regime_detector.detect_regime(features)


# --------------------------------------------------
# Crash prediction
# --------------------------------------------------

logger.info("Running crash predictor")

crash_report = crash_predictor.predict(features)


# --------------------------------------------------
# Print results
# --------------------------------------------------

print("Crash Prediction Report")


print(f"\nStock: {symbol}")

print("\nCrash Probability:",
      crash_report["crash_probability"], "%")

print("Risk Level:",
      crash_report["risk_level"])

print("Recommendation:",
      crash_report["recommendation"])

print("\nMetrics:")

for key, value in crash_report["metrics"].items():
    print(f"  {key}: {value}")

print("\nFull Report:")
print(crash_report)
