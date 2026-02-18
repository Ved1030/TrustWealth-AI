import sys
import os

sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from ai_engine.sentiment_engine import SentimentEngine


engine = SentimentEngine()

result = engine.analyze_sentiment("RELIANCE.NS")

print("\nSentiment Result:")
print(result)
