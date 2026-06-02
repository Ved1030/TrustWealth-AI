export interface StockTicker {
  symbol: string;
  price: number;
  change: number;
}

export interface StockHistory {
  date: string;
  price: number;
}

export interface LiveStockDataPoint {
  time: string;
  price: number;
  volume?: number;
}

export interface RealtimePrice {
  price: number;
  change: number;
  changePercent: number;
  high: number;
  low: number;
  volume: number;
  timestamp: string;
}

export type ChartRange = "1D" | "1W" | "1M" | "3M" | "1Y" | "ALL";

export interface ChartConfig {
  range: ChartRange;
  symbol: string;
  interval: "1m" | "5m" | "15m" | "1h" | "1d";
}

export const RANGE_DAYS: Record<ChartRange, number> = {
  "1D": 1,
  "1W": 7,
  "1M": 30,
  "3M": 90,
  "1Y": 365,
  "ALL": 9999,
};

export const RANGE_INTERVALS: Record<ChartRange, string> = {
  "1D": "1m",
  "1W": "5m",
  "1M": "15m",
  "3M": "1h",
  "1Y": "1d",
  "ALL": "1d",
};
