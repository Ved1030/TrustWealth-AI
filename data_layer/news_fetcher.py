import requests
import pandas as pd
from typing import Optional, List

from utils.logger import LoggerManager
from backend.config import config


class NewsFetcher:
    """
    Fetch financial news for stocks and markets.
    """

    def __init__(self):

        self.logger = LoggerManager.get_logger(self.__class__.__name__)

        self.api_key = config.get_api_key("news_api")

        self.base_url = "https://newsapi.org/v2/everything"

        if not self.api_key:
            self.logger.warning(
                "News API key not found. News fetching may fail."
            )

    def fetch_news(
        self,
        query: str,
        limit: int = 10
    ) -> pd.DataFrame:
        """
        Fetch news articles for a given query.

        Example:
        query = "AAPL"
        """

        try:

            self.logger.info(f"Fetching news for query: {query}")

            params = {

                "q": query,
                "pageSize": limit,
                "sortBy": "publishedAt",
                "apiKey": self.api_key,
                "language": "en"
            }

            response = requests.get(
                self.base_url,
                params=params,
                timeout=10
            )

            if response.status_code != 200:

                raise Exception(
                    f"News API error: {response.status_code}"
                )

            data = response.json()

            articles = data.get("articles", [])

            df = self._process_articles(articles, query)

            self.logger.info(
                f"Fetched {len(df)} news articles"
            )

            return df

        except Exception as e:

            self.logger.error(
                f"Error fetching news: {str(e)}"
            )

            raise

    def fetch_multiple_news(
        self,
        queries: List[str],
        limit: int = 5
    ) -> dict:

        results = {}

        for query in queries:

            try:

                results[query] = self.fetch_news(
                    query,
                    limit
                )

            except Exception as e:

                self.logger.error(
                    f"Failed news fetch for {query}: {str(e)}"
                )

                results[query] = None

        return results

    def _process_articles(
        self,
        articles: list,
        query: str
    ) -> pd.DataFrame:
        """
        Convert articles into structured DataFrame
        """

        processed = []

        for article in articles:

            processed.append({

                "query": query,
                "title": article.get("title"),
                "description": article.get("description"),
                "content": article.get("content"),
                "source": article.get("source", {}).get("name"),
                "published_at": article.get("publishedAt"),
                "url": article.get("url")
            })

        df = pd.DataFrame(processed)

        return df
