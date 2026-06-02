import { useState, useCallback, useEffect, useRef, type Dispatch, type SetStateAction } from "react";
import {
  searchQuery,
  getSearchSuggestions,
  SearchResultItem,
  SearchResponse,
} from "@/services/search";

export class CompanyNotFoundError extends Error {
  constructor(public query: string) {
    super(`Company "${query}" not found`);
    this.name = "CompanyNotFoundError";
  }
}

interface UseSmartSearchReturn {
  query: string;
  setQuery: (q: string) => void;
  suggestions: SearchResultItem[];
  isOpen: boolean;
  setIsOpen: (v: boolean) => void;
  loading: boolean;
  error: CompanyNotFoundError | null;
  resolve: (q: string) => Promise<SearchResponse>;
  activeIndex: number;
  setActiveIndex: Dispatch<SetStateAction<number>>;
  recentSearches: string[];
  addRecent: (symbol: string) => void;
  clearRecent: () => void;
}

const RECENT_KEY = "trustwealth_recent_searches";
const MAX_RECENT = 6;

function loadRecent(): string[] {
  try {
    const raw = sessionStorage.getItem(RECENT_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveRecent(searches: string[]): void {
  try {
    sessionStorage.setItem(RECENT_KEY, JSON.stringify(searches));
  } catch {}
}

export function useSmartSearch(): UseSmartSearchReturn {
  const [query, setQuery] = useState("");
  const [suggestions, setSuggestions] = useState<SearchResultItem[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<CompanyNotFoundError | null>(null);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [recentSearches, setRecentSearches] = useState<string[]>(loadRecent);
  const cacheRef = useRef<Map<string, SearchResultItem[]>>(new Map());
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed || trimmed.length < 1) {
      setSuggestions([]);
      setIsOpen(false);
      setActiveIndex(-1);
      return;
    }

    const cached = cacheRef.current.get(trimmed);
    if (cached) {
      setSuggestions(cached);
      setIsOpen(true);
      return;
    }

    if (timerRef.current) clearTimeout(timerRef.current);

    timerRef.current = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await getSearchSuggestions(trimmed);
        if (res.success && res.suggestions) {
          cacheRef.current.set(trimmed, res.suggestions);
          setSuggestions(res.suggestions);
          setIsOpen(true);
        }
      } catch {
      } finally {
        setLoading(false);
      }
    }, 300);

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [query]);

  const resolve = useCallback(async (q: string): Promise<SearchResponse> => {
    setError(null);
    setQuery("");
    setIsOpen(false);
    try {
      const result = await searchQuery(q);
      if (!result.success) {
        const err = new CompanyNotFoundError(q);
        setError(err);
        throw err;
      }
      return result;
    } catch (e) {
      if (e instanceof CompanyNotFoundError) throw e;
      const err = new CompanyNotFoundError(q);
      setError(err);
      throw err;
    }
  }, []);

  const addRecent = useCallback((symbol: string) => {
    setRecentSearches((prev) => {
      const next = [symbol, ...prev.filter((s) => s !== symbol)].slice(
        0,
        MAX_RECENT
      );
      saveRecent(next);
      return next;
    });
  }, []);

  const clearRecent = useCallback(() => {
    setRecentSearches([]);
    sessionStorage.removeItem(RECENT_KEY);
  }, []);

  return {
    query,
    setQuery,
    suggestions,
    isOpen,
    setIsOpen,
    loading,
    error,
    resolve,
    activeIndex,
    setActiveIndex,
    recentSearches,
    addRecent,
    clearRecent,
  };
}
