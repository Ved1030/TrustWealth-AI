"use client";

import { useState, useEffect, memo, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useRouter } from "next/navigation";
import {
  Search, Bell, TrendingUp, Clock, Sparkles, Lock,
} from "lucide-react";
import { clsx } from "clsx";
import { MarketTickerBar } from "@/components/charts/MarketTickerBar";
import { useAuth } from "@/context/AuthContext";
import { logRender } from "@/lib/perf";

const trendingSearches = ["RELIANCE", "TCS", "INFY", "HDFCBANK", "ICICIBANK", "AAPL", "TSLA", "BTC-USD"];

const SearchDropdown = memo(function SearchDropdown({ onSearch }: { onSearch: (s: string) => void }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: -4, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -4, scale: 0.96 }}
      transition={{ duration: 0.15 }}
      className="absolute top-full mt-2 left-0 right-0 bg-card border border-border rounded-xl shadow-2xl shadow-black/50 overflow-hidden z-50"
    >
      <div className="p-3">
        <div className="flex items-center gap-2 mb-2">
          <TrendingUp size={12} className="text-primary" />
          <span className="text-[10px] font-semibold text-muted tracking-widest uppercase">
            Trending
          </span>
        </div>
        <div className="flex flex-wrap gap-2">
          {trendingSearches.map((s) => (
            <button
              key={s}
              onMouseDown={() => onSearch(s)}
              className="px-3 py-1.5 text-xs font-semibold text-foreground bg-white/5 hover:bg-primary/10 hover:text-primary rounded-lg border border-border transition-all"
              type="button"
            >
              {s}
            </button>
          ))}
        </div>
      </div>
      <div className="border-t border-border p-3">
        <div className="flex items-center gap-2 mb-2">
          <Clock size={12} className="text-muted" />
          <span className="text-[10px] font-semibold text-muted tracking-widest uppercase">
            Recent
          </span>
        </div>
        <p className="text-xs text-muted">No recent searches</p>
      </div>
    </motion.div>
  );
});

const TimeDisplay = memo(function TimeDisplay() {
  const [currentTime, setCurrentTime] = useState("");

  useEffect(() => {
    const update = () => {
      setCurrentTime(
        new Date().toLocaleTimeString("en-US", {
          hour12: false,
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        })
      );
    };
    update();
    const interval = setInterval(update, 1000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-card border-border border">
      <Sparkles size={12} className="text-warning" />
      <span className="text-[10px] font-mono text-muted-foreground font-medium">
        {currentTime}
      </span>
    </div>
  );
});

export const TopNavbar = memo(function TopNavbar() {
  logRender("TopNavbar");
  const router = useRouter();
  const { user, isGuest } = useAuth();
  const [query, setQuery] = useState("");
  const [searchFocused, setSearchFocused] = useState(false);

  const handleSearch = useCallback((symbol: string) => {
    setQuery("");
    setSearchFocused(false);
    router.push(`/dashboard?symbol=${symbol.toUpperCase()}`);
  }, [router]);

  const handleSubmit = useCallback((e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim()) handleSearch(query.trim().toUpperCase());
  }, [query, handleSearch]);

  const initials = user?.name
    ? user.name
        .split(" ")
        .map((n) => n[0])
        .join("")
        .toUpperCase()
        .slice(0, 2)
    : "U";

  return (
    <>
      <header className="h-16 border-b border-border bg-navbar/80 backdrop-blur-xl sticky top-0 z-30 shrink-0">
        <div className="h-full flex items-center gap-4 px-4 lg:px-6">
          <form
            onSubmit={handleSubmit}
            className="relative flex-1 max-w-md"
          >
            <div
              className={clsx(
                "relative flex items-center h-10 rounded-xl border transition-all duration-300",
                searchFocused
                  ? "border-primary/50 bg-card shadow-[0_0_20px_rgba(0,229,255,0.05)]"
                  : "border-border bg-card/50 hover:border-secondary"
              )}
            >
              <Search
                size={16}
                className={clsx(
                  "ml-3 transition-colors shrink-0",
                  searchFocused ? "text-primary" : "text-muted"
                )}
              />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onFocus={() => setSearchFocused(true)}
                onBlur={() => setTimeout(() => setSearchFocused(false), 200)}
                placeholder="Search any symbol..."
                className="flex-1 bg-transparent px-3 text-sm text-foreground placeholder-muted font-medium outline-none tracking-wide"
              />
              {query && (
                <kbd className="mr-2 hidden sm:flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-mono text-muted bg-white/5 border border-border shrink-0">
                  <span>⌘</span>K
                </kbd>
              )}
            </div>

            <AnimatePresence>
              {searchFocused && !query && (
                <SearchDropdown onSearch={handleSearch} />
              )}
            </AnimatePresence>
          </form>

          <div className="flex items-center gap-2 shrink-0">
            <div className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-card border-border border">
              <div className="relative">
                <div className="w-1.5 h-1.5 rounded-full bg-success animate-ping-slow absolute inset-0" />
                <div className="w-1.5 h-1.5 rounded-full bg-success relative" />
              </div>
              <span className="text-[10px] font-mono text-success font-semibold tracking-wider">
                AI ACTIVE
              </span>
            </div>

            <TimeDisplay />

            <button className="relative flex items-center justify-center w-10 h-10 rounded-xl hover:bg-white/5 border border-transparent hover:border-border transition-all text-muted hover:text-foreground">
              <Bell size={18} />
              <span className="absolute top-2 right-2 w-1.5 h-1.5 rounded-full bg-primary shadow-[0_0_6px_var(--primary)]" />
            </button>

            <div className="flex items-center gap-3 pl-2 border-l border-border">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary to-success flex items-center justify-center shadow-lg shadow-primary/20 overflow-hidden shrink-0">
                {user?.avatar ? (
                  <img src={user.avatar} alt="" className="w-full h-full object-cover" />
                ) : (
                  <span className="text-xs font-black text-primary-foreground">{initials}</span>
                )}
              </div>
              <div className="hidden sm:block">
                <p className="text-xs font-semibold text-foreground leading-tight flex items-center gap-1.5">
                  {user?.name || "User"}
                  {isGuest && <Lock size={10} className="text-warning" />}
                </p>
                <p className="text-[10px] text-muted flex items-center gap-1">
                  {isGuest ? (
                    <>
                      <span className="w-1.5 h-1.5 rounded-full bg-warning inline-block" />
                      Guest Mode
                    </>
                  ) : (
                    `${(user?.subscriptionTier || "Free").charAt(0).toUpperCase() + (user?.subscriptionTier || "Free").slice(1)} Tier`
                  )}
                </p>
              </div>
            </div>
          </div>
        </div>
      </header>
      <MarketTickerBar />
    </>
  );
});
