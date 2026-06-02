import api from "./api";
import { StockTicker } from "@/types/stock";

export const getTicker = async (): Promise<StockTicker[]> => {
  try {
    const resp: any = await api.get("/stock/ticker");
    const raw: any[] = resp?.data ?? [];
    return raw.map((item: any) => ({
      symbol: item.symbol ?? "",
      price: item.price ?? 0,
      change: item.change_percent ?? item.change ?? 0,
    }));
  } catch {
    return [];
  }
};
