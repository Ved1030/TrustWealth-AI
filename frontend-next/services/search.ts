import api from "./api";

export interface SearchResultItem {
  symbol: string;
  company_name: string;
  exchange: string;
  score: number;
}

export interface SearchResponse {
  success: boolean;
  query: string;
  symbol?: string;
  company_name?: string;
  exchange?: string;
  message?: string;
}

export interface SuggestionsResponse {
  success: boolean;
  query: string;
  suggestions: SearchResultItem[];
}

export const searchQuery = async (query: string): Promise<SearchResponse> => {
  const resp: any = await api.get("/search", { params: { query } });
  return resp;
};

export const getSearchSuggestions = async (
  query: string
): Promise<SuggestionsResponse> => {
  const resp: any = await api.get("/search/suggestions", {
    params: { query },
  });
  return resp;
};
