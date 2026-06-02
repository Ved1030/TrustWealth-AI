"use client";

import { useState, InputHTMLAttributes, forwardRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Search, TrendingUp, Clock } from "lucide-react";
import { clsx } from "clsx";

interface SearchInputProps extends InputHTMLAttributes<HTMLInputElement> {
  trending?: string[];
  onSelectTrending?: (symbol: string) => void;
}

export const SearchInput = forwardRef<HTMLInputElement, SearchInputProps>(
  ({ trending = [], onSelectTrending, className, ...props }, ref) => {
    const [focused, setFocused] = useState(false);

    return (
      <div className="relative">
        <div
          className={clsx(
            "relative flex items-center h-10 rounded-xl border transition-all duration-300",
            focused
              ? "border-primary/50 bg-card shadow-[0_0_20px_rgba(0,229,255,0.05)]"
              : "border-border bg-card/50 hover:border-secondary",
            className
          )}
        >
          <Search
            size={16}
            className={clsx(
              "ml-3 transition-colors shrink-0",
              focused ? "text-primary" : "text-muted"
            )}
          />
          <input
            ref={ref}
            type="text"
            onFocus={() => setFocused(true)}
            onBlur={() => setTimeout(() => setFocused(false), 200)}
            className="flex-1 bg-transparent px-3 text-sm text-foreground placeholder-muted font-medium outline-none tracking-wide"
            {...props}
          />
        </div>

        <AnimatePresence>
          {focused && !props.value && trending.length > 0 && (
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
                  {trending.map((s) => (
                    <button
                      key={s}
                      onMouseDown={() => onSelectTrending?.(s)}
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
          )}
        </AnimatePresence>
      </div>
    );
  }
);

SearchInput.displayName = "SearchInput";
