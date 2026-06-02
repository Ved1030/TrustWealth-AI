import api from "./api";
import { StockHistory } from "@/types/stock";

export const getStockHistory = async (symbol: string, range = "1M"): Promise<StockHistory[]> => {
  const resp: any = await api.get(`/stock/history/${symbol}?range=${range}`);
  return resp?.data ?? [];
};
