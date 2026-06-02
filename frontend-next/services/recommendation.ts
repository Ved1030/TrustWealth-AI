import api from "./api";

export const getRecommendation = async (symbol: string): Promise<{ recommendation: string }> => {
  return await api.get(`/recommendation/${symbol}`);
};
