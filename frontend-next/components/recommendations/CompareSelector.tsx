"use client";

import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Search, ChevronDown, TrendingUp } from "lucide-react";
import { clsx } from "clsx";
import type { SignalItem } from "@/services/recommendations";

interface CompareSelectorProps {
  label: string;
  value: string;
  options: SignalItem[];
  onSelect: (symbol: string) => void;
  excludeSymbol?: string;
}

export default function CompareSelector({
  label,
  value,
  options,
  onSelect,
  excludeSymbol,
}: CompareSelectorProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const ref = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  const selected = options.find((o) => o.symbol === value);

  const filtered = options.filter((o) => {
    if (o.symbol === excludeSymbol) return false;
    if (!query) return true;
    const q = query.toUpperCase();
    return (
      o.symbol.includes(q) ||
      o.company_name.toUpperCase().includes(q)
    );
  });

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => {
          setOpen(!open);
          if (!open) setTimeout(() => inputRef.current?.focus(), 50);
          else setQuery("");
        }}
        className={clsx(
          "w-full flex items-center gap-2 px-3 py-2 rounded-xl border transition-all text-left",
          selected
            ? "bg-primary/5 border-primary/20"
            : "bg-card border-border hover:border-border/80"
        )}
      >
        {selected ? (
          <>
            <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-primary/20 to-primary/5 border border-primary/10 flex items-center justify-center text-[9px] font-bold text-primary shrink-0">
              {selected.symbol.charAt(0)}
            </div>
            <div className="min-w-0 flex-1">
              <span className="text-xs font-bold text-foreground block truncate">
                {selected.symbol}
              </span>
              <span className="text-[9px] text-muted-foreground block truncate">
                {selected.company_name}
              </span>
            </div>
          </>
        ) : (
          <span className="text-xs text-muted-foreground">{label}</span>
        )}
        <ChevronDown size={12} className={clsx("text-muted-foreground shrink-0 transition-transform", open && "rotate-180")} />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.12 }}
            className="absolute top-full mt-1 left-0 w-full bg-card border border-border rounded-xl shadow-2xl shadow-black/40 overflow-hidden z-50"
          >
            <div className="relative border-b border-border/50">
              <Search size={11} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search symbol or company..."
                className="w-full h-8 bg-transparent pl-8 pr-3 text-[11px] text-foreground placeholder-muted outline-none"
              />
            </div>
            <div className="max-h-52 overflow-y-auto divide-y divide-border/20">
              {filtered.length === 0 ? (
                <div className="p-3 text-center">
                  <p className="text-[11px] text-muted-foreground">No matches</p>
                </div>
              ) : (
                filtered.map((o, i) => (
                  <button
                    key={`${o.symbol}-${i}`}
                    onClick={() => {
                      onSelect(o.symbol);
                      setOpen(false);
                      setQuery("");
                    }}
                    className={clsx(
                      "w-full flex items-center gap-2 px-3 py-2 text-left transition-all",
                      o.symbol === value
                        ? "bg-primary/10"
                        : "hover:bg-white/5"
                    )}
                  >
                    <div className="w-6 h-6 rounded bg-gradient-to-br from-primary/20 to-primary/5 border border-primary/10 flex items-center justify-center text-[8px] font-bold text-primary shrink-0">
                      {o.symbol.charAt(0)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <span className="text-[11px] font-semibold text-foreground">{o.symbol}</span>
                      <span className="block text-[9px] text-muted-foreground truncate">{o.company_name}</span>
                    </div>
                    <span className="text-[9px] font-bold text-success">+{o.upside_potential}%</span>
                  </button>
                ))
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
