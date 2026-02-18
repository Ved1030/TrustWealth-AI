import pandas as pd
from typing import Dict, Optional

from utils.logger import LoggerManager


class DataFusion:
    """
    Combines stock data, news data, and validation results
    into a unified dataset for AI engines.
    """

    def __init__(self):

        self.logger = LoggerManager.get_logger(self.__class__.__name__)

    def fuse_stock_and_news(
        self,
        stock_df: pd.DataFrame,
        news_df: Optional[pd.DataFrame] = None,
        validation_report: Optional[Dict] = None
    ) -> pd.DataFrame:
        """
        Fuse stock data with news sentiment metadata and validation info.
        """

        try:

            if stock_df is None or stock_df.empty:
                raise ValueError("Stock DataFrame is empty")

            self.logger.info("Starting data fusion process")

            fused_df = stock_df.copy()

            # Add validation quality score
            if validation_report:

                quality_score = validation_report.get(
                    "quality_score", None
                )

                fused_df["data_quality_score"] = quality_score

                self.logger.info(
                    f"Added quality score: {quality_score}"
                )

            # Add news metadata
            if news_df is not None and not news_df.empty:

                news_summary = self._summarize_news(news_df)

                fused_df["news_count"] = news_summary["news_count"]

                fused_df["latest_news_date"] = news_summary[
                    "latest_news_date"
                ]

                self.logger.info(
                    f"Added news summary: {news_summary}"
                )

            else:

                fused_df["news_count"] = 0

                fused_df["latest_news_date"] = None

                self.logger.info("No news data provided")

            self.logger.info(
                f"Data fusion complete. Rows: {len(fused_df)}"
            )

            return fused_df

        except Exception as e:

            self.logger.error(
                f"Data fusion failed: {str(e)}"
            )

            raise

    # ----------------------------------------
    # Helper functions
    # ----------------------------------------

    def _summarize_news(
        self,
        news_df: pd.DataFrame
    ) -> Dict:
        """
        Create summary statistics from news data.
        """

        news_count = len(news_df)

        latest_news_date = None

        if "published_at" in news_df.columns:

            latest_news_date = news_df[
                "published_at"
            ].max()

        return {
            "news_count": news_count,
            "latest_news_date": latest_news_date
        }
