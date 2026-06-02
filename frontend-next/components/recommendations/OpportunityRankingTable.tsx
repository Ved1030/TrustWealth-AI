"use client";

import { useState, useMemo } from "react";
import { motion } from "framer-motion";
import {
  ArrowUpDown, TrendingUp, TrendingDown, ChevronDown,
  Brain, Target, Eye,
} from "lucide-react";
import { clsx } from "clsx";
import type { SignalItem } from "@/services/recommendations";

interface OpportunityRankingTableProps {
  items: SignalItem[];
  loading?: boolean;
  onAnalyze?: (symbol: string) => void;
}

type SortKey = "confidence" | "ai_score" | "upside_potential" | "downside_risk" | "current_price";

export default function OpportunityRankingTable({
  items,
  loading,
  onAnalyze,
}: OpportunityRankingTableProps) {
  const [sortKey, setSortKey] = useState<SortKey>("confidence");
  const [sortDesc, setSortDesc] = useState(true);
  const [page, setPage] = useState(0);
  const perPage = 10;

  const sorted = useMemo(() => {
    const copy = [...items];
    copy.sort((a, b) => {
      const av = a[sortKey] as number;
      const bv = b[sortKey] as number;
      return sortDesc ? bv - av : av - bv;
    });
    return copy;
  }, [items, sortKey, sortDesc]);

  const paged = sorted.slice(page * perPage, (page + 1) * perPage);
  const totalPages = Math.ceil(sorted.length / perPage);

  function toggleSort(key: SortKey) {
    if (sortKey === key) setSortDesc(!sortDesc);
    else {
      setSortKey(key);
      setSortDesc(true);
    }
    setPage(0);
  }

  const cols: { key: SortKey; label: string }[] = [
    { key: "confidence", label: "Confidence" },
    { key: "ai_score", label: "AI Score" },
    { key: "upside_potential", label: "Upside" },
    { key: "downside_risk", label: "Risk" },
    { key: "current_price", label: "Price" },
  ];

  if (loading) {
    return (
      <div className="rounded-xl bg-card border border-border p-4">
        <div className="animate-pulse space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-10 bg-white/5 rounded-lg" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-xl bg-card border border-border overflow-hidden">
      <div className="p-3 border-b border-border/50">
        <div className="flex items-center gap-2">
          <Target size={13} className="text-primary" />
          <span className="text-xs font-bold text-foreground">
            AI Opportunity Ranking
          </span>
          <span className="text-[10px] font-semibold text-muted-foreground bg-white/5 px-2 py-0.5 rounded-full">
            {sorted.length} ranked
          </span>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-[11px]">
          <thead>
            <tr className="border-b border-border/50">
              <th className="text-left py-2.5 px-3 text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">
                Stock
              </th>
              <th className="text-left py-2.5 px-3 text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">
                Recommendation
              </th>
              {cols.map((col) => (
                <th
                  key={col.key}
                  onClick={() => toggleSort(col.key)}
                  className="text-left py-2.5 px-3 text-[10px] font-semibold text-muted-foreground uppercase tracking-wider cursor-pointer hover:text-foreground transition-colors"
                >
                  <div className="flex items-center gap-1">
                    {col.label}
                    <ArrowUpDown size={10} className={clsx(sortKey === col.key && "text-primary")} />
                  </div>
                </th>
              ))}
              <th className="text-right py-2.5 px-3 text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">
                Action
              </th>
            </tr>
          </thead>
          <tbody>
            {paged.map((item, i) => (
              <motion.tr
                key={`${item.symbol}-${i}`}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: i * 0.02 }}
                className="border-b border-border/30 hover:bg-white/[0.02] transition-colors"
              >
                <td className="py-2.5 px-3">
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded bg-gradient-to-br from-primary/20 to-primary/5 border border-primary/10 flex items-center justify-center text-[9px] font-bold text-primary">
                      {item.symbol.charAt(0)}
                    </div>
                    <div>
                      <span className="font-semibold text-foreground text-[11px]">
                        {item.symbol}
                      </span>
                      <span className="block text-[9px] text-muted-foreground">
                        {item.company_name}
                      </span>
                    </div>
                  </div>
                </td>
                <td className="py-2.5 px-3">
                  <span
                    className={clsx(
                      "text-[10px] font-bold",
                      item.recommendation === "STRONG BUY" && "text-emerald-400",
                      item.recommendation === "BUY" && "text-success",
                      item.recommendation === "HOLD" && "text-warning",
                      item.recommendation === "SELL" && "text-danger"
                    )}
                  >
                    {item.recommendation}
                  </span>
                </td>
                <td className="py-2.5 px-3">
                  <div className="flex items-center gap-1.5">
                    <div className="w-16 h-1.5 bg-border/30 rounded-full overflow-hidden">
                      <div
                        className={clsx(
                          "h-full rounded-full",
                          item.confidence >= 80
                            ? "bg-emerald-400"
                            : item.confidence >= 60
                              ? "bg-success"
                              : item.confidence >= 40
                                ? "bg-warning"
                                : "bg-danger"
                        )}
                        style={{ width: `${item.confidence}%` }}
                      />
                    </div>
                    <span className="text-[10px] font-semibold text-foreground w-8">
                      {item.confidence}%
                    </span>
                  </div>
                </td>
                <td className="py-2.5 px-3">
                  <div className="flex items-center gap-1">
                    <Brain size={10} className="text-primary" />
                    <span className="font-semibold text-foreground">{item.ai_score}</span>
                  </div>
                </td>
                <td className="py-2.5 px-3">
                  <span className="text-success font-semibold">
                    +{item.upside_potential}%
                  </span>
                </td>
                <td className="py-2.5 px-3">
                  <span
                    className={clsx(
                      "font-semibold",
                      item.downside_risk > 20 ? "text-danger" : "text-muted-foreground"
                    )}
                  >
                    {item.downside_risk}%
                  </span>
                </td>
                <td className="py-2.5 px-3">
                  <span className="font-semibold text-foreground">
                    ₹{item.current_price}
                  </span>
                </td>
                <td className="py-2.5 px-3 text-right">
                  {onAnalyze && (
                    <button
                      onClick={() => onAnalyze(item.symbol)}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-primary/10 border border-primary/20 text-[9px] font-semibold text-primary hover:bg-primary/20 transition-all"
                    >
                      <Eye size={9} />
                      View
                    </button>
                  )}
                </td>
              </motion.tr>
            ))}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-between px-3 py-2 border-t border-border/50">
          <span className="text-[10px] text-muted-foreground">
            Page {page + 1} of {totalPages}
          </span>
          <div className="flex items-center gap-1">
            {Array.from({ length: totalPages }).map((_, i) => (
              <button
                key={i}
                onClick={() => setPage(i)}
                className={clsx(
                  "w-6 h-6 rounded text-[10px] font-semibold transition-all",
                  i === page
                    ? "bg-primary/10 text-primary"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {i + 1}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
