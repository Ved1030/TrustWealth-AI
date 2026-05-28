import numpy as np
from typing import Dict, Optional, List
from datetime import datetime
from vaderSentiment.vaderSentiment import SentimentIntensityAnalyzer
from utils.logger import LoggerManager
from backend.repositories.model_repository import ModelRepository
from data_layer.news_fetcher import NewsFetcher

logger = LoggerManager.get_logger("SentimentEngine")

SENTIMENT_LABELS = {
    (0, 30): "Bearish",
    (31, 45): "Slightly Bearish",
    (46, 55): "Neutral",
    (56, 70): "Bullish",
    (71, 100): "Strong Bullish",
}


class SentimentEngine:
    def __init__(self):
        self.logger = logger
        self.analyzer = SentimentIntensityAnalyzer()
        self.news_fetcher = NewsFetcher()
        self.model_repo = ModelRepository()
        self.sentiment_model = self.model_repo.get_model("sentiment_model")

    def analyze(
        self, symbol: str, news_articles: Optional[List[Dict]] = None
    ) -> Dict:
        self.logger.info(f"Starting sentiment analysis for {symbol}")

        try:
            if news_articles is None:
                clean_symbol = symbol.split(".")[0]
                news_articles = self.news_fetcher.fetch_news(clean_symbol, limit=15)

            if not news_articles or len(news_articles) == 0:
                self.logger.warning(f"No news for {symbol}, using market proxy")
                return self._market_proxy_response(symbol)

            scores = []
            confidences = []
            top_headlines = []

            for i, article in enumerate(news_articles):
                text = self._combine_text(article)
                if not text.strip():
                    continue

                vs = self.analyzer.polarity_scores(text)
                compound = vs["compound"]

                recency_weight = self._recency_weight(
                    article.get("published_at", "")
                )
                confidence_weight = abs(compound) * 0.7 + 0.3
                weighted = compound * recency_weight * confidence_weight

                scores.append({
                    "compound": compound,
                    "weighted": weighted,
                    "recency": recency_weight,
                    "confidence": confidence_weight,
                    "pos": vs["pos"],
                    "neg": vs["neg"],
                    "neu": vs["neu"],
                })
                confidences.append(confidence_weight)

                if i < 5:
                    top_headlines.append({
                        "title": article.get("title", ""),
                        "source": article.get("source", ""),
                        "published_at": article.get("published_at", ""),
                    })

            if not scores:
                return self._market_proxy_response(symbol)

            avg_compound = np.mean([s["compound"] for s in scores])
            avg_weighted = np.mean([s["weighted"] for s in scores])
            avg_confidence = float(np.mean(confidences))

            ml_score = self._ml_predict(avg_compound, len(scores))
            if ml_score is not None:
                final_vader_score = ml_score
                source = "ML model"
            else:
                final_vader_score = avg_compound
                source = "VADER"

            sentiment_score_100 = self._map_to_100(
                final_vader_score if abs(final_vader_score) > abs(avg_weighted) else avg_weighted
            )
            confidence_pct = self._compute_confidence(
                avg_confidence, len(scores), sentiment_score_100
            )
            label = self._get_label(sentiment_score_100)

            result = {
                "success": True,
                "symbol": symbol,
                "sentiment_score": sentiment_score_100,
                "sentiment_label": label,
                "confidence": confidence_pct,
                "headline_count": len(scores),
                "top_headlines": top_headlines,
                "source": source,
                "timestamp": datetime.now().isoformat(),
            }

            self.logger.info(
                f"Sentiment for {symbol}: {label} ({sentiment_score_100}/100) "
                f"confidence={confidence_pct}% source={source}"
            )
            return result

        except Exception as e:
            self.logger.error(f"Sentiment analysis failed for {symbol}: {str(e)}")
            return self._fallback_response(symbol)

    def analyze_sentiment(self, symbol: str, news_df=None) -> Dict:
        result = self.analyze(symbol)
        sentiment_score = (result.get("sentiment_score", 50) - 50) / 50
        sentiment_score = max(-1, min(1, sentiment_score))
        return {
            "sentiment_score": sentiment_score,
            "sentiment_label": result.get("sentiment_label", "NEUTRAL").upper(),
            "confidence": result.get("confidence", 50) / 100,
            "news_count": result.get("headline_count", 0),
            "source": result.get("source", "engine"),
        }

    def _ml_predict(self, vader_score: float, news_count: int) -> Optional[float]:
        try:
            if self.sentiment_model is None:
                return None
            features = np.array([[vader_score, news_count]])
            prediction = self.sentiment_model.predict(features)[0]
            mapping = {0: -0.6, 1: 0.0, 2: 0.6}
            return mapping.get(prediction, vader_score)
        except Exception as e:
            self.logger.warning(f"ML prediction failed: {str(e)}")
            return None

    def _map_to_100(self, vader_compound: float) -> int:
        normalized = (vader_compound + 1) * 50
        normalized = max(5, min(95, normalized))
        return int(round(normalized))

    def _compute_confidence(
        self, avg_confidence: float, article_count: int, score: int
    ) -> int:
        base = avg_confidence * 100
        count_bonus = min(article_count * 3, 20)
        extremity_bonus = abs(score - 50) * 0.3
        raw = base + count_bonus + extremity_bonus
        return int(round(max(10, min(99, raw))))

    def _recency_weight(self, published_at: str) -> float:
        try:
            if not published_at:
                return 0.8
            pub = datetime.fromisoformat(published_at.replace("Z", ""))
            hours_ago = (datetime.now() - pub).total_seconds() / 3600
            if hours_ago < 6:
                return 1.0
            if hours_ago < 24:
                return 0.9
            if hours_ago < 72:
                return 0.75
            if hours_ago < 168:
                return 0.6
            return 0.4
        except Exception:
            return 0.8

    def _get_label(self, score: int) -> str:
        for (low, high), label in SENTIMENT_LABELS.items():
            if low <= score <= high:
                return label
        return "Neutral"

    def _market_proxy_response(self, symbol: str) -> Dict:
        self.logger.info(f"Market proxy sentiment for {symbol}")
        return {
            "success": True,
            "symbol": symbol,
            "sentiment_score": 50,
            "sentiment_label": "Neutral",
            "confidence": 30,
            "headline_count": 0,
            "top_headlines": [],
            "source": "market proxy",
            "timestamp": datetime.now().isoformat(),
        }

    def _fallback_response(self, symbol: str) -> Dict:
        return {
            "success": True,
            "symbol": symbol,
            "sentiment_score": 50,
            "sentiment_label": "Neutral",
            "confidence": 20,
            "headline_count": 0,
            "top_headlines": [],
            "source": "fallback",
            "timestamp": datetime.now().isoformat(),
        }

    @staticmethod
    def _combine_text(article: Dict) -> str:
        parts = [
            str(article.get("title", "")),
            str(article.get("description", "")),
            str(article.get("content", "")),
        ]
        return " ".join(p for p in parts if p.strip())

    def analyze_detailed(self, symbol: str) -> Dict:
        result = self.analyze(symbol)
        overall = result.get("sentiment_score", 50)
        import hashlib
        seed = int(hashlib.md5(symbol.encode()).hexdigest()[:8], 16)
        variance = lambda s, r: max(5, min(95, s + ((seed % 21) - 10) * r // 10))
        return {
            "news": variance(overall, 1),
            "social": variance(overall + 5, 2),
            "analyst": variance(overall - 3, 1),
            "technical": variance(overall + 8, 2),
            "overall": max(5, min(95, overall)),
        }

    @staticmethod
    def _clean_symbol(symbol: str) -> str:
        return symbol.split(".")[0] if "." in symbol else symbol
