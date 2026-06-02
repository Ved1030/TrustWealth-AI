"use client";

import { motion } from "framer-motion";
import { Filter, RotateCcw, ChevronDown } from "lucide-react";
import { useState, useRef, useEffect } from "react";

interface RecommendationFiltersProps {
  filters: {
    recommendation: string;
    sector: string;
    riskLevel: string;
    marketCap: string;
    confidence: string;
    timeHorizon: string;
    country: string;
    sortBy: string;
    sortOrder: string;
  };
  setFilter: (key: string, value: string) => void;
  resetFilters: () => void;
  activeCount: number;
}

const RECOMMENDATION_OPTIONS = ["", "STRONG BUY", "BUY", "HOLD", "SELL"];
const SECTOR_OPTIONS = [
  "", "Technology", "Banking", "Energy", "Consumer", "Pharma",
  "Automotive", "Infrastructure", "Financial Services", "Telecom",
  "Metals", "Power", "Insurance", "Healthcare", "E-Commerce",
  "Entertainment", "Semiconductor",
];
const RISK_OPTIONS = ["", "Low", "Medium", "High"];
const EXCHANGE_OPTIONS = ["", "NSE", "US", "BSE"];
const HORIZON_OPTIONS = ["", "Intraday", "Swing", "Short Term", "Long Term"];

function Select({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: string[];
  onChange: (v: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  const display = value || label;

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen(!open)}
        className={`flex items-center justify-between gap-2 w-full h-8 px-3 rounded-lg text-[11px] font-medium border transition-all ${
          value
            ? "bg-primary/5 border-primary/20 text-foreground"
            : "bg-card border-border text-muted-foreground hover:text-foreground"
        }`}
      >
        <span className="truncate">{display}</span>
        <ChevronDown
          size={11}
          className={`shrink-0 transition-transform ${open ? "rotate-180" : ""}`}
        />
      </button>
      {open && (
        <div className="absolute top-full mt-1 left-0 w-44 bg-card border border-border rounded-xl shadow-2xl shadow-black/40 overflow-hidden z-50 max-h-56 overflow-y-auto">
          {options.map((opt) => (
            <button
              key={opt}
              onClick={() => {
                onChange(opt);
                setOpen(false);
              }}
              className={`w-full text-left px-3 py-2 text-[11px] font-medium transition-all ${
                opt === value
                  ? "bg-primary/10 text-primary"
                  : "text-muted-foreground hover:text-foreground hover:bg-white/5"
              }`}
            >
              {opt || `All ${label}`}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export default function RecommendationFilters({
  filters,
  setFilter,
  resetFilters,
  activeCount,
}: RecommendationFiltersProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-xl bg-card border border-border p-4"
    >
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <Filter size={13} className="text-primary" />
          <span className="text-xs font-bold text-foreground">Smart Filters</span>
          {activeCount > 0 && (
            <span className="text-[10px] font-semibold text-primary bg-primary/10 px-2 py-0.5 rounded-full">
              {activeCount} active
            </span>
          )}
        </div>
        {activeCount > 0 && (
          <button
            onClick={resetFilters}
            className="flex items-center gap-1 text-[10px] font-semibold text-muted-foreground hover:text-foreground transition-colors"
          >
            <RotateCcw size={10} />
            Reset
          </button>
        )}
      </div>
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-7 gap-2">
        <Select
          label="Recommendation"
          value={filters.recommendation}
          options={RECOMMENDATION_OPTIONS}
          onChange={(v) => setFilter("recommendation", v)}
        />
        <Select
          label="Sector"
          value={filters.sector}
          options={SECTOR_OPTIONS}
          onChange={(v) => setFilter("sector", v)}
        />
        <Select
          label="Risk Level"
          value={filters.riskLevel}
          options={RISK_OPTIONS}
          onChange={(v) => setFilter("riskLevel", v)}
        />
        <Select
          label="Exchange"
          value={filters.country}
          options={EXCHANGE_OPTIONS}
          onChange={(v) => setFilter("country", v)}
        />
        <Select
          label="Horizon"
          value={filters.timeHorizon}
          options={HORIZON_OPTIONS}
          onChange={(v) => setFilter("timeHorizon", v)}
        />
        <Select
          label="Sort By"
          value={filters.sortBy || "confidence"}
          options={["confidence", "ai_score", "upside", "risk"]}
          onChange={(v) => setFilter("sortBy", v)}
        />
        <Select
          label="Order"
          value={filters.sortOrder || "desc"}
          options={["desc", "asc"]}
          onChange={(v) => setFilter("sortOrder", v)}
        />
      </div>
    </motion.div>
  );
}
