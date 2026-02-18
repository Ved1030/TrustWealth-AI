import sys
import os

sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from data_layer.stock_fetcher import StockFetcher
from data_layer.data_cleaner import DataCleaner
from data_layer.feature_engineering import FeatureEngineer

from ai_engine.risk_engine import RiskEngine
from ai_engine.sentiment_engine import SentimentEngine
from ai_engine.regime_detector import RegimeDetector
from ai_engine.confidence_engine import ConfidenceEngine


fetcher = StockFetcher()
cleaner = DataCleaner()
engineer = FeatureEngineer()

risk_engine = RiskEngine()
sentiment_engine = SentimentEngine()
regime_detector = RegimeDetector()

confidence_engine = ConfidenceEngine()


symbol = "RELIANCE.NS"

df = fetcher.fetch_stock_data(symbol)

cleaned = cleaner.clean_stock_data(df)

features = engineer.generate_features(cleaned)


risk_report = risk_engine.analyze_risk(features)

sentiment_report = sentiment_engine.analyze_sentiment(symbol)

regime_report = regime_detector.detect_regime(features)


confidence_report = confidence_engine.calculate_confidence(
    risk_report,
    sentiment_report,
    regime_report
)

print("\nConfidence Report:")
print(confidence_report)
