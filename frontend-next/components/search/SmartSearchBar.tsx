"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { Search, TrendingUp, Clock, X, Loader2, ArrowUpRight } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useSmartSearch, CompanyNotFoundError } from "@/hooks/useSmartSearch";
import CompanyNotFoundModal from "./CompanyNotFoundModal";

interface SmartSearchBarProps {
  onAnalyze: (symbol: string) => void;
  trendingSymbols?: string[];
}

const DEFAULT_TRENDING = [
  "RELIANCE.NS",
  "TCS.NS",
  "INFY.NS",
  "HDFCBANK.NS",
  "ICICIBANK.NS",
  "AAPL",
];

export default function SmartSearchBar({
  onAnalyze,
  trendingSymbols = DEFAULT_TRENDING,
}: SmartSearchBarProps) {
  const {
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
  } = useSmartSearch();

  const [showTrending, setShowTrending] = useState(false);
  const [showRecent, setShowRecent] = useState(false);
  const [showNotFound, setShowNotFound] = useState(false);
  const [notFoundQuery, setNotFoundQuery] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const totalItems = query
    ? suggestions.length
    : showRecent
      ? recentSearches.length
      : 0;

  const handleSelect = useCallback(
    async (value: string) => {
      setIsOpen(false);
      setShowTrending(false);
      setShowRecent(false);
      setQuery("");
      try {
        const result = await resolve(value);
        if (result.success && result.symbol) {
          addRecent(result.symbol);
          onAnalyze(result.symbol);
        }
      } catch (e) {
        if (e instanceof CompanyNotFoundError) {
          setNotFoundQuery(value);
          setShowNotFound(true);
        }
      }
    },
    [resolve, addRecent, onAnalyze, setIsOpen, setQuery]
  );

  const handleSubmit = useCallback(
    async (e?: React.FormEvent) => {
      e?.preventDefault();
      if (!query.trim()) return;

      if (activeIndex >= 0 && activeIndex < suggestions.length) {
        handleSelect(suggestions[activeIndex].symbol);
        return;
      }

      if (activeIndex >= 0 && !query && showRecent && activeIndex < recentSearches.length) {
        handleSelect(recentSearches[activeIndex]);
        return;
      }

      await handleSelect(query.trim());
    },
    [query, activeIndex, suggestions, recentSearches, showRecent, handleSelect]
  );

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        setActiveIndex((prev) => (prev < totalItems - 1 ? prev + 1 : 0));
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setActiveIndex((prev) => (prev > 0 ? prev - 1 : totalItems - 1));
      } else if (e.key === "Enter") {
        e.preventDefault();
        handleSubmit();
      } else if (e.key === "Escape") {
        setIsOpen(false);
        setShowTrending(false);
        setShowRecent(false);
        inputRef.current?.blur();
      }
    },
    [totalItems, handleSubmit, setIsOpen]
  );

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
        setShowTrending(false);
        setShowRecent(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [setIsOpen]);

  return (
    <>
      <div ref={containerRef} className="relative">
        <form onSubmit={handleSubmit} className="relative">
          <Search
            size={14}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-muted"
          />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              if (e.target.value) {
                setShowTrending(false);
                setShowRecent(false);
                setIsOpen(true);
              } else {
                setShowTrending(false);
                setShowRecent(true);
              }
              setActiveIndex(-1);
            }}
            onFocus={() => {
              if (query) {
                setIsOpen(true);
              } else {
                setShowRecent(true);
              }
            }}
            placeholder="Search company or symbol..."
            className="w-44 lg:w-60 h-9 bg-card border border-border rounded-lg pl-8 pr-8 text-xs text-foreground placeholder-muted outline-none focus:border-primary/40 transition-all"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setIsOpen(false);
                setShowRecent(true);
                inputRef.current?.focus();
              }}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-muted hover:text-foreground transition-colors"
            >
              <X size={12} />
            </button>
          )}
        </form>

        <AnimatePresence>
          {isOpen && suggestions.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.15 }}
              className="absolute top-full mt-1 right-0 w-72 bg-card border border-border rounded-xl shadow-2xl shadow-black/40 overflow-hidden z-50"
            >
              {loading && (
                <div className="flex items-center justify-center py-3">
                  <Loader2 size={14} className="animate-spin text-muted-foreground" />
                </div>
              )}
              {!loading && (
                <div>
                  <div className="px-2.5 pt-2 pb-1">
                    <div className="flex items-center gap-1.5 mb-1">
                      <Search size={10} className="text-primary" />
                      <span className="text-[9px] font-semibold text-muted uppercase tracking-widest">
                        Suggestions
                      </span>
                    </div>
                  </div>
                  <div className="pb-1">
                    {suggestions.map((item, i) => (
                      <button
                        key={`${item.symbol}-${item.company_name}-${i}`}
                        type="button"
                        onMouseDown={() => handleSelect(item.symbol)}
                        onMouseEnter={() => setActiveIndex(i)}
                        className={`w-full flex items-center justify-between px-3 py-2 text-xs transition-all ${
                          i === activeIndex
                            ? "bg-white/5 text-foreground"
                            : "text-muted-foreground hover:text-foreground hover:bg-white/5"
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <span className="font-bold text-foreground text-[11px]">
                            {item.symbol.replace(".NS", "")}
                          </span>
                          <span className="text-muted-foreground truncate max-w-[150px]">
                            {item.company_name}
                          </span>
                        </div>
                        <span
                          className={`text-[9px] font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded ${
                            item.exchange === "NSE"
                              ? "bg-primary/10 text-primary"
                              : item.exchange === "US"
                                ? "bg-success/10 text-success"
                                : item.exchange === "CRYPTO"
                                  ? "bg-warning/10 text-warning"
                                  : "bg-white/5 text-muted-foreground"
                          }`}
                        >
                          {item.exchange}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </motion.div>
          )}

          {!query && showRecent && recentSearches.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.15 }}
              className="absolute top-full mt-1 right-0 w-72 bg-card border border-border rounded-xl shadow-2xl shadow-black/40 overflow-hidden z-50"
            >
              <div className="px-2.5 pt-2 pb-1">
                <div className="flex items-center justify-between mb-1">
                  <div className="flex items-center gap-1.5">
                    <Clock size={10} className="text-muted-foreground" />
                    <span className="text-[9px] font-semibold text-muted uppercase tracking-widest">
                      Recent
                    </span>
                  </div>
                  <button
                    onClick={clearRecent}
                    className="text-[9px] text-muted-foreground hover:text-foreground transition-colors"
                  >
                    Clear
                  </button>
                </div>
              </div>
              <div className="pb-1">
                {recentSearches.map((symbol, i) => (
                  <button
                    key={symbol}
                    type="button"
                    onMouseDown={() => handleSelect(symbol)}
                    onMouseEnter={() => setActiveIndex(i)}
                    className={`w-full flex items-center gap-2.5 px-3 py-2 text-xs transition-all ${
                      i === activeIndex
                        ? "bg-white/5 text-foreground"
                        : "text-muted-foreground hover:text-foreground hover:bg-white/5"
                    }`}
                  >
                    <Clock size={11} className="text-muted-foreground shrink-0" />
                    <span className="font-semibold text-foreground">
                      {symbol.replace(".NS", "")}
                    </span>
                  </button>
                ))}
              </div>
            </motion.div>
          )}

          {!query && !showRecent && showTrending && (
            <motion.div
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.15 }}
              className="absolute top-full mt-1 right-0 w-72 bg-card border border-border rounded-xl shadow-2xl shadow-black/40 overflow-hidden z-50"
            >
              <div className="p-2.5">
                <div className="flex items-center gap-1.5 mb-2">
                  <TrendingUp size={11} className="text-primary" />
                  <span className="text-[9px] font-semibold text-muted uppercase tracking-widest">
                    Trending
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-1">
                  {trendingSymbols.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onMouseDown={() => handleSelect(s)}
                      className="flex items-center gap-1.5 px-2 py-1.5 rounded-lg text-[11px] font-semibold text-muted-foreground hover:text-foreground hover:bg-white/5 transition-all"
                    >
                      <ArrowUpRight size={10} className="text-primary shrink-0" />
                      <span>{s.replace(".NS", "")}</span>
                    </button>
                  ))}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <CompanyNotFoundModal
        isOpen={showNotFound}
        query={notFoundQuery}
        onClose={() => setShowNotFound(false)}
        onRetry={() => {
          setShowNotFound(false);
          inputRef.current?.focus();
        }}
      />
    </>
  );
}
