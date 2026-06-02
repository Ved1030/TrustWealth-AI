import api from "./api";

export const getCrashProbability = async (symbol: string): Promise<{ crash_probability: number }> => {
  return await api.get(`/crash/${symbol}`);
};
