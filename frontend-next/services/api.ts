import axios from "axios";
import { deduplicateRequest } from "@/lib/cache";
import { logApiCall } from "@/lib/perf";

const TOKEN_KEY = "trustwealth_token";

const api = axios.create({
  baseURL: "http://localhost:8000",
  timeout: 60000,
  headers: {
    "Content-Type": "application/json",
  },
});

api.interceptors.request.use(
  (config) => {
    if (typeof window !== "undefined") {
      const token = localStorage.getItem(TOKEN_KEY);
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

api.interceptors.response.use(
  (response) => {
    return response.data;
  },
  (error) => {
    if (error.response) {
      const data = error.response.data || {};
      const status = error.response.status;
      const raw = data.detail || data.message || data.error || "";
      const detail = typeof raw === "string" ? raw : JSON.stringify(raw);
      if (status === 401 && typeof window !== "undefined") {
        localStorage.removeItem(TOKEN_KEY);
      }
      return Promise.reject(new Error(detail || `Request failed with status ${status}`));
    }
    if (error.code === "ECONNABORTED") {
      return Promise.reject(new Error("Request timed out"));
    }
    return Promise.reject(new Error("Cannot reach backend server. Is it running on port 8000?"));
  }
);

type RequestConfig = {
  url: string;
  method?: string;
  params?: any;
  data?: any;
  useCache?: boolean;
  cacheTime?: number;
  staleTime?: number;
};

async function apiGet<T = any>(url: string, params?: any, config?: RequestConfig): Promise<T> {
  const start = performance.now();
  try {
    const result = await api.get(url, { params });
    logApiCall(url, performance.now() - start);
    return result as T;
  } catch (err) {
    throw err;
  }
}

async function cachedApiGet<T = any>(
  url: string,
  params?: any,
  config?: { staleTime?: number; cacheTime?: number }
): Promise<T> {
  return deduplicateRequest<T>(
    url,
    params,
    () => apiGet<T>(url, params),
    { staleTime: config?.staleTime ?? 15_000, cacheTime: config?.cacheTime ?? 30_000 }
  );
}

export { apiGet, cachedApiGet };
export default api;
