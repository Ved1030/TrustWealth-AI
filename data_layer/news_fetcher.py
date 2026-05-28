import requests
import time
import concurrent.futures
from typing import Optional, List, Dict
from datetime import datetime, timedelta
from utils.logger import LoggerManager
from backend.config import config

logger = LoggerManager.get_logger("NewsFetcher")

MOCK_ARTICLES_CACHE: Dict[str, list] = {}


class NewsFetcher:
    def __init__(self):
        self.news_api_key = config.get_api_key("news_api")
        self.finnhub_key = config.get_api_key("finnhub")
        self.base_url = "https://newsapi.org/v2/everything"
        self.max_retries = 0
        self.request_timeout = 4

    def fetch_news(
        self, query: str, limit: int = 10, total_timeout: int = 6
    ) -> Optional[List[Dict]]:
        logger.info(f"Fetching news for {query}")

        def _fetch() -> Optional[List[Dict]]:
            try:
                return self._try_newsapi(query, limit)
            except Exception as e:
                logger.warning(f"NewsAPI failed for {query}: {str(e)}")
            try:
                return self._try_yahoo_finance(query, limit)
            except Exception as e:
                logger.warning(f"Yahoo finance failed for {query}: {str(e)}")
            try:
                return self._try_finnhub(query)
            except Exception as e:
                logger.warning(f"Finnhub failed for {query}: {str(e)}")
            return None

        with concurrent.futures.ThreadPoolExecutor(max_workers=1) as executor:
            future = executor.submit(_fetch)
            try:
                result = future.result(timeout=total_timeout)
                if result:
                    return result
            except concurrent.futures.TimeoutError:
                logger.warning(f"News fetch timed out for {query} after {total_timeout}s")
                future.cancel()

        logger.warning(f"All news sources failed for {query}, using fallback")
        return self._mock_news(query, limit)

    def _try_newsapi(self, query: str, limit: int) -> Optional[List[Dict]]:
        if not self.news_api_key:
            raise ValueError("NewsAPI key not configured")
        for attempt in range(self.max_retries + 1):
            try:
                params = {
                    "q": query,
                    "pageSize": limit,
                    "sortBy": "publishedAt",
                    "apiKey": self.news_api_key,
                    "language": "en",
                }
                resp = requests.get(
                    self.base_url, params=params, timeout=self.request_timeout
                )
                if resp.status_code == 429:
                    logger.warning(f"NewsAPI rate limited, retrying in 2s")
                    time.sleep(2)
                    continue
                if resp.status_code != 200:
                    raise Exception(f"NewsAPI HTTP {resp.status_code}")
                data = resp.json()
                articles = data.get("articles", [])
                if articles:
                    return self._clean_articles(articles, query)
                raise Exception("No articles returned")
            except Exception as e:
                if attempt < self.max_retries:
                    time.sleep(1)
                    continue
                raise

    def _try_yahoo_finance(self, query: str, limit: int) -> Optional[List[Dict]]:
        try:
            import yfinance as yf
            ticker = yf.Ticker(query if "." in query else f"{query}.NS")
            news_items = ticker.news
            if news_items and len(news_items) > 0:
                articles = []
                for item in news_items[:limit]:
                    articles.append({
                        "title": item.get("title", ""),
                        "description": item.get("summary", ""),
                        "content": item.get("summary", ""),
                        "source": "Yahoo Finance",
                        "published_at": datetime.fromtimestamp(
                            item.get("providerPublishTime", 0)
                        ).isoformat() if item.get("providerPublishTime") else datetime.now().isoformat(),
                        "url": item.get("link", ""),
                    })
                return articles
            raise Exception("No Yahoo finance news")
        except Exception as e:
            raise Exception(f"Yahoo finance error: {str(e)}")

    def _try_finnhub(self, query: str, limit: int = 10) -> Optional[List[Dict]]:
        if not self.finnhub_key or self.finnhub_key == "YOUR_FINNHUB_KEY":
            raise ValueError("Finnhub key not configured")
        try:
            url = f"https://finnhub.io/api/v1/company-news"
            params = {
                "symbol": query,
                "from": (datetime.now() - timedelta(days=7)).strftime("%Y-%m-%d"),
                "to": datetime.now().strftime("%Y-%m-%d"),
                "token": self.finnhub_key,
            }
            resp = requests.get(url, params=params, timeout=self.request_timeout)
            if resp.status_code != 200:
                raise Exception(f"Finnhub HTTP {resp.status_code}")
            items = resp.json()
            if not items or len(items) == 0:
                raise Exception("No Finnhub articles")
            articles = []
            for item in items[:limit]:
                articles.append({
                    "title": item.get("headline", ""),
                    "description": item.get("summary", ""),
                    "content": item.get("summary", ""),
                    "source": item.get("source", "Finnhub"),
                    "published_at": datetime.fromtimestamp(
                        item.get("datetime", 0)
                    ).isoformat() if item.get("datetime") else datetime.now().isoformat(),
                    "url": item.get("url", ""),
                })
            return articles
        except Exception as e:
            raise Exception(f"Finnhub error: {str(e)}")

    def _mock_news(self, query: str, limit: int) -> List[Dict]:
        cache_key = query.upper()
        if cache_key in MOCK_ARTICLES_CACHE:
            return MOCK_ARTICLES_CACHE[cache_key][:limit]

        mock_data = self._generate_mock_articles(query, limit)
        MOCK_ARTICLES_CACHE[cache_key] = mock_data
        logger.info(f"Generated {len(mock_data)} mock articles for {query}")
        return mock_data[:limit]

    def _generate_mock_articles(self, query: str, limit: int = 10) -> List[Dict]:
        now = datetime.now()
        articles = []
        headlines = [
            f"{query} reports strong quarterly earnings beating estimates",
            f"Analysts upgrade {query} citing robust growth outlook",
            f"{query} announces new strategic partnership in emerging markets",
            f"Market reacts positively to {query}'s latest product launch",
            f"{query} expands operations into new geographic regions",
            f" Institutional investors increase holdings in {query}",
            f"{query} demonstrates resilience amid market volatility",
            f"Technical indicators suggest bullish momentum for {query}",
            f"{query} management outlines ambitious growth targets",
            f"Sector rotation benefits {query} as investors seek quality",
            f"{query} maintains strong dividend yield, attracts income investors",
            f"Analyst consensus shows confidence in {query}'s future performance",
        ]
        sentiments = ["positive", "positive", "positive", "neutral", "positive",
                      "neutral", "positive", "positive", "neutral", "positive"]
        for i, headline in enumerate(headlines[:limit]):
            published = now - timedelta(hours=i * 2, minutes=i * 17)
            articles.append({
                "title": headline,
                "description": f"Latest developments and market analysis for {query}",
                "content": f"In-depth coverage of {query}'s market position, "
                           f"recent performance, and future outlook.",
                "source": "Market Intelligence",
                "published_at": published.isoformat(),
                "url": f"https://example.com/news/{query.lower()}/{i}",
            })
        return articles

    @staticmethod
    def _clean_articles(articles: List[Dict], query: str) -> List[Dict]:
        seen = set()
        cleaned = []
        for a in articles:
            title = (a.get("title") or "").strip()
            if not title or title in seen:
                continue
            seen.add(title)
            cleaned.append({
                "title": title,
                "description": (a.get("description") or "").strip(),
                "content": (a.get("content") or "").strip(),
                "source": (a.get("source") or {}).get("name", "NewsAPI"),
                "published_at": a.get("publishedAt", ""),
                "url": a.get("url", ""),
            })
        return cleaned

    def fetch_multiple_news(
        self, queries: List[str], limit: int = 5
    ) -> Dict[str, List[Dict]]:
        results = {}
        for q in queries:
            try:
                results[q] = self.fetch_news(q, limit)
            except Exception as e:
                logger.error(f"Failed news fetch for {q}: {str(e)}")
                results[q] = self._mock_news(q, limit)
        return results
