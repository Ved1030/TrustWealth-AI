import numpy as np
import pandas as pd

from typing import Dict, Optional

from vaderSentiment.vaderSentiment import SentimentIntensityAnalyzer

from utils.logger import LoggerManager

from backend.repositories.model_repository import ModelRepository

from data_layer.news_fetcher import NewsFetcher


class SentimentEngine:
    """
    Sentiment analysis engine using:

    • sentiment_model.pkl (ML model)
    • VADER fallback (rule-based)

    Hybrid institutional approach.
    """

    def __init__(self):

        self.logger = LoggerManager.get_logger(
            self.__class__.__name__
        )

        # Rule-based analyzer fallback

        self.analyzer = SentimentIntensityAnalyzer()

        self.news_fetcher = NewsFetcher()

        # Load ML model

        self.model_repo = ModelRepository()

        self.sentiment_model = (
            self.model_repo.get_model("sentiment_model")
        )

    # --------------------------------------------------
    # Main sentiment analysis pipeline
    # --------------------------------------------------

    def analyze_sentiment(
        self,
        symbol: str,
        news_df: Optional[pd.DataFrame] = None
    ) -> Dict:

        try:

            self.logger.info(
                f"Starting sentiment analysis for {symbol}"
            )

            # Fetch news if not provided

            if news_df is None:

                clean_symbol = self._clean_symbol(
                    symbol
                )

                self.logger.info(
                    f"Fetching news using cleaned symbol: {clean_symbol}"
                )

                news_df = self.news_fetcher.fetch_news(
                    clean_symbol,
                    limit=10
                )

            # Handle empty news

            if news_df is None or news_df.empty:

                return self._neutral_response()

            vader_scores = []

            for _, row in news_df.iterrows():

                text = self._combine_text(row)

                if not text.strip():

                    continue

                score = (
                    self.analyzer
                    .polarity_scores(text)["compound"]
                )

                vader_scores.append(score)

            if len(vader_scores) == 0:

                return self._neutral_response()

            vader_sentiment = (
                sum(vader_scores) / len(vader_scores)
            )

            # Try ML prediction

            ml_sentiment = self._ml_predict(
                vader_sentiment,
                len(vader_scores)
            )

            # Use ML if available, else fallback to VADER

            if ml_sentiment is not None:

                sentiment_score = ml_sentiment

                source = "ML model"

            else:

                sentiment_score = vader_sentiment

                source = "VADER fallback"

            sentiment_label = (
                self._get_sentiment_label(
                    sentiment_score
                )
            )

            confidence = abs(sentiment_score)

            result = {

                "sentiment_score": float(
                    round(sentiment_score, 3)
                ),

                "sentiment_label": sentiment_label,

                "confidence": float(
                    round(confidence, 3)
                ),

                "news_count": len(vader_scores),

                "source": source

            }

            self.logger.info(
                f"Sentiment analysis complete: "
                f"{sentiment_label} "
                f"({sentiment_score:.3f}) "
                f"using {source}"
            )

            return result

        except Exception as e:

            self.logger.error(
                f"Sentiment analysis failed: {str(e)}"
            )

            raise

    # --------------------------------------------------
    # ML prediction
    # --------------------------------------------------

    def _ml_predict(
        self,
        vader_score: float,
        news_count: int
    ) -> float | None:

        try:

            if self.sentiment_model is None:

                self.logger.warning(
                    "Sentiment ML model not available, using VADER"
                )

                return None

            features = np.array([[
                vader_score,
                news_count
            ]])

            prediction = (
                self.sentiment_model
                .predict(features)[0]
            )

            mapping = {

                0: -0.6,  # NEGATIVE
                1: 0.0,   # NEUTRAL
                2: 0.6    # POSITIVE

            }

            sentiment_score = mapping.get(
                prediction,
                vader_score
            )

            return sentiment_score

        except Exception as e:

            self.logger.error(
                f"Sentiment ML prediction failed: {str(e)}"
            )

            return None

    # --------------------------------------------------
    # Neutral fallback
    # --------------------------------------------------

    def _neutral_response(self) -> Dict:

        return {

            "sentiment_score": 0.0,

            "sentiment_label": "NEUTRAL",

            "confidence": 0.0,

            "news_count": 0,

            "source": "No news"

        }

    # --------------------------------------------------
    # Helper functions
    # --------------------------------------------------

    def _clean_symbol(
        self,
        symbol: str
    ) -> str:

        if "." in symbol:

            return symbol.split(".")[0]

        return symbol

    def _combine_text(
        self,
        row: pd.Series
    ) -> str:

        title = str(row.get("title", ""))

        description = str(
            row.get("description", "")
        )

        content = str(
            row.get("content", "")
        )

        return f"{title} {description} {content}"

    def _get_sentiment_label(
        self,
        score: float
    ) -> str:

        if score >= 0.05:

            return "POSITIVE"

        elif score <= -0.05:

            return "NEGATIVE"

        else:

            return "NEUTRAL"
