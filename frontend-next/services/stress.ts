import api from "./api";

export interface StressReport {
  drawdown: number;
  worst_case: string;
  ai_report: string;
}

export const getStressTest = async (symbol: string): Promise<StressReport> => {
  return await api.get(`/stress/${symbol}`);
};
