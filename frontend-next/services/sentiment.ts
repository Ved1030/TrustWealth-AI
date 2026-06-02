import api from "./api";

export interface SentimentResponse {
  success: boolean;
  symbol: string;
  sentiment_score: number;
  sentiment_label: string;
  confidence: number;
  headline_count: number;
  top_headlines: Array<{
    title: string;
    source: string;
    published_at: string;
  }>;
  source: string;
  timestamp: string;
}

export const getSentiment = async (
  symbol: string
): Promise<SentimentResponse> => {
  return await api.get(`/sentiment/${symbol}`);
};

export const getTrendingSentiment = async (): Promise<{
  success: boolean;
  market_sentiment: number;
  market_label: string;
  symbols_analyzed: number;
  data: SentimentResponse[];
}> => {
  return await api.get("/sentiment/trending");
};

export const getMarketSentiment = async (): Promise<{
  success: boolean;
  market_sentiment: number;
  market_label: string;
  data: SentimentResponse[];
}> => {
  return await api.get("/market/sentiment");
};
