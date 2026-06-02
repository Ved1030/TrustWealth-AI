"use client";

import { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowUpDown, Search, Trash2, Edit3, TrendingUp, TrendingDown,
  ChevronLeft, ChevronRight, ExternalLink, Filter, AlertTriangle,
} from "lucide-react";
import Link from "next/link";
import type { Holding, PortfolioAnalysisResult } from "@/types/portfolio";

interface HoldingsTableProps {
  holdings: Holding[];
  analysis?: PortfolioAnalysisResult | null;
  onDelete: (id: string) => void;
  onEdit: (holding: Holding) => void;
}

type SortKey = "symbol" | "quantity" | "avg_price" | "current_price" | "investment" | "current_value" | "pnl" | "weight" | "sector";
type SortDir = "asc" | "desc";

const ITEMS_PER_PAGE = 10;

function safeNum(v: any): number | null {
  if (v === null || v === undefined) return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

export function HoldingsTable({ holdings, analysis, onDelete, onEdit }: HoldingsTableProps) {
  const [search, setSearch] = useState("");
  const [sortKey, setSortKey] = useState<SortKey>("weight");
  const [sortDir, setSortDir] = useState<SortDir>("desc");
  const [page, setPage] = useState(1);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const [sectorFilter, setSectorFilter] = useState<string>("");

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir(sortDir === "asc" ? "desc" : "asc");
    } else {
      setSortKey(key);
      setSortDir("desc");
    }
  };

  // Build a lookup from holdings_data for current_price, weight, pnl, beta
  const holdingDataMap = useMemo(() => {
    const map = new Map<string, any>();
    if (analysis?.holdings_data) {
      for (const hd of analysis.holdings_data) {
        map.set(hd.symbol, hd);
      }
    }
    return map;
  }, [analysis]);

  const sectors = useMemo(() => {
    const s = new Set<string>();
    for (const h of holdings) {
      if (h.sector) s.add(h.sector);
    }
    return Array.from(s).sort();
  }, [holdings]);

  const marketDataAvailable = useMemo(() => {
    for (const h of holdings) {
      const hd = holdingDataMap.get(h.symbol);
      if (safeNum(hd?.current_price) !== null) return true;
    }
    return false;
  }, [holdings, holdingDataMap]);

  const processed = useMemo(() => {
    let filtered = holdings.filter((h) => {
      if (sectorFilter && h.sector !== sectorFilter) return false;
      return (
        h.symbol.toLowerCase().includes(search.toLowerCase()) ||
        h.sector.toLowerCase().includes(search.toLowerCase())
      );
    });

    filtered.sort((a, b) => {
      const hdA = holdingDataMap.get(a.symbol);
      const hdB = holdingDataMap.get(b.symbol);
      const curA = safeNum(hdA?.current_price) ?? (sortKey === "current_price" ? -Infinity : a.avg_price);
      const curB = safeNum(hdB?.current_price) ?? (sortKey === "current_price" ? -Infinity : b.avg_price);
      const invA = a.quantity * a.avg_price;
      const invB = b.quantity * b.avg_price;
      const valA = a.quantity * curA;
      const valB = b.quantity * curB;
      const pnlA = valA - invA;
      const pnlB = valB - invB;
      const wA = safeNum(hdA?.weight) ?? 0;
      const wB = safeNum(hdB?.weight) ?? 0;

      let cmp = 0;
      switch (sortKey) {
        case "symbol": cmp = a.symbol.localeCompare(b.symbol); break;
        case "quantity": cmp = a.quantity - b.quantity; break;
        case "avg_price": cmp = a.avg_price - b.avg_price; break;
        case "current_price": cmp = curA - curB; break;
        case "investment": cmp = invA - invB; break;
        case "current_value": cmp = valA - valB; break;
        case "pnl": cmp = pnlA - pnlB; break;
        case "weight": cmp = wA - wB; break;
        case "sector": cmp = a.sector.localeCompare(b.sector); break;
      }
      return sortDir === "asc" ? cmp : -cmp;
    });

    return filtered;
  }, [holdings, search, sortKey, sortDir, sectorFilter, holdingDataMap]);

  const totalPages = Math.max(1, Math.ceil(processed.length / ITEMS_PER_PAGE));
  const paginated = processed.slice((page - 1) * ITEMS_PER_PAGE, page * ITEMS_PER_PAGE);

  const SortHeader = ({ label, sortKey: sk }: { label: string; sortKey: SortKey }) => (
    <button
      onClick={() => toggleSort(sk)}
      className="flex items-center gap-1 text-[10px] font-semibold text-muted uppercase tracking-wider hover:text-foreground transition-colors whitespace-nowrap"
    >
      {label}
      <ArrowUpDown size={10} className={sortKey === sk ? "text-primary" : "text-muted"} />
    </button>
  );

  if (!holdings.length) return null;

  return (
    <div className="space-y-3">
      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
        <div className="relative flex-1 max-w-xs">
          <Search size={12} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <input
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            placeholder="Search symbol or sector..."
            className="w-full h-9 bg-background border border-border rounded-lg pl-9 pr-3 text-xs text-foreground placeholder-muted outline-none focus:border-primary/30 transition-all"
          />
        </div>
        <div className="flex items-center gap-2">
          <Filter size={11} className="text-muted" />
          <select
            value={sectorFilter}
            onChange={(e) => { setSectorFilter(e.target.value); setPage(1); }}
            className="h-9 bg-background border border-border rounded-lg px-3 text-[11px] text-foreground outline-none focus:border-primary/30 transition-all"
          >
            <option value="">All Sectors</option>
            {sectors.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>
      </div>

      {!marketDataAvailable && holdings.length > 0 && (
        <div className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-danger/5 border border-danger/10">
          <AlertTriangle size={13} className="text-danger shrink-0" />
          <span className="text-xs text-muted-foreground">Market data unavailable — prices and P&amp;L cannot be calculated right now</span>
        </div>
      )}

      <div className="overflow-x-auto rounded-xl border border-border">
        <table className="w-full min-w-[900px]">
          <thead>
            <tr className="border-b border-border bg-white/[0.02]">
              <th className="px-3 py-3 text-left"><SortHeader label="Symbol" sortKey="symbol" /></th>
              <th className="px-3 py-3 text-left"><SortHeader label="Sector" sortKey="sector" /></th>
              <th className="px-3 py-3 text-right"><SortHeader label="Qty" sortKey="quantity" /></th>
              <th className="px-3 py-3 text-right"><SortHeader label="Avg Buy" sortKey="avg_price" /></th>
              <th className="px-3 py-3 text-right"><SortHeader label="Current" sortKey="current_price" /></th>
              <th className="px-3 py-3 text-right"><SortHeader label="Investment" sortKey="investment" /></th>
              <th className="px-3 py-3 text-right"><SortHeader label="Cur. Value" sortKey="current_value" /></th>
              <th className="px-3 py-3 text-right"><SortHeader label="P&L" sortKey="pnl" /></th>
              <th className="px-3 py-3 text-right"><SortHeader label="P&L %" sortKey="pnl" /></th>
              <th className="px-3 py-3 text-right"><SortHeader label="Weight" sortKey="weight" /></th>
              <th className="px-3 py-3 text-right w-16">Actions</th>
            </tr>
          </thead>
          <tbody>
            <AnimatePresence mode="popLayout">
              {paginated.map((holding, i) => {
                const hd = holdingDataMap.get(holding.symbol);
                const currentPrice = safeNum(hd?.current_price);
                const investment = holding.quantity * holding.avg_price;
                const currentValue = currentPrice !== null ? holding.quantity * currentPrice : null;
                const pnl = currentValue !== null ? currentValue - investment : null;
                const pnlPct = pnl !== null && investment > 0 ? (pnl / investment) * 100 : null;
                const weight = safeNum(hd?.weight);

                return (
                  <motion.tr
                    key={holding.id}
                    layout
                    initial={{ opacity: 0, y: -8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, x: 20 }}
                    transition={{ delay: i * 0.03 }}
                    className="border-b border-border/50 last:border-0 hover:bg-white/[0.02] transition-colors group"
                  >
                    <td className="px-3 py-3">
                      <Link
                        href={`/portfolio/stock/${holding.symbol}`}
                        className="flex items-center gap-1.5 hover:text-primary transition-colors"
                      >
                        <span className="text-xs font-bold text-foreground font-mono group-hover:text-primary transition-colors">{holding.symbol}</span>
                        <ExternalLink size={10} className="opacity-0 group-hover:opacity-100 text-primary transition-opacity" />
                      </Link>
                    </td>
                    <td className="px-3 py-3">
                      <span className="text-[11px] text-muted-foreground">{holding.sector || "—"}</span>
                    </td>
                    <td className="px-3 py-3 text-right">
                      <span className="text-xs font-mono text-foreground">{holding.quantity}</span>
                    </td>
                    <td className="px-3 py-3 text-right">
                      <span className="text-xs font-mono text-foreground">₹{holding.avg_price.toLocaleString("en-IN", { minimumFractionDigits: 2 })}</span>
                    </td>
                    <td className="px-3 py-3 text-right">
                      {currentPrice !== null ? (
                        <span className="text-xs font-mono text-foreground">₹{currentPrice.toLocaleString("en-IN", { minimumFractionDigits: 2 })}</span>
                      ) : (
                        <span className="text-[11px] text-muted-foreground">—</span>
                      )}
                    </td>
                    <td className="px-3 py-3 text-right">
                      <span className="text-xs font-mono text-muted-foreground">₹{investment.toLocaleString("en-IN", { minimumFractionDigits: 0 })}</span>
                    </td>
                    <td className="px-3 py-3 text-right">
                      {currentValue !== null ? (
                        <span className="text-xs font-mono text-foreground">₹{currentValue.toLocaleString("en-IN", { minimumFractionDigits: 0 })}</span>
                      ) : (
                        <span className="text-[11px] text-muted-foreground">—</span>
                      )}
                    </td>
                    <td className="px-3 py-3 text-right">
                      {pnl !== null ? (
                        <span className={`text-xs font-mono font-semibold ${pnl >= 0 ? "text-success" : "text-danger"}`}>
                          {pnl >= 0 ? "+" : ""}₹{pnl.toLocaleString("en-IN", { minimumFractionDigits: 0 })}
                        </span>
                      ) : (
                        <span className="text-[11px] text-muted-foreground">—</span>
                      )}
                    </td>
                    <td className="px-3 py-3 text-right">
                      {pnlPct !== null ? (
                        <span className={`text-xs font-mono font-semibold ${pnlPct >= 0 ? "text-success" : "text-danger"}`}>
                          {pnlPct >= 0 ? "+" : ""}{pnlPct.toFixed(2)}%
                        </span>
                      ) : (
                        <span className="text-[11px] text-muted-foreground">—</span>
                      )}
                    </td>
                    <td className="px-3 py-3 text-right">
                      {weight !== null ? (
                        <span className="text-xs font-mono text-foreground">{weight.toFixed(1)}%</span>
                      ) : (
                        <span className="text-[11px] text-muted-foreground">—</span>
                      )}
                    </td>
                    <td className="px-3 py-3 text-right">
                      <div className="flex items-center justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <Link
                          href={`/portfolio/stock/${holding.symbol}`}
                          className="w-7 h-7 rounded-lg hover:bg-primary/10 text-muted hover:text-primary transition-all flex items-center justify-center"
                        >
                          <ExternalLink size={11} />
                        </Link>
                        <button
                          onClick={() => onEdit(holding)}
                          className="w-7 h-7 rounded-lg hover:bg-primary/10 text-muted hover:text-primary transition-all flex items-center justify-center"
                        >
                          <Edit3 size={11} />
                        </button>
                        {confirmDelete === holding.id ? (
                          <button
                            onClick={() => { onDelete(holding.id); setConfirmDelete(null); }}
                            className="w-7 h-7 rounded-lg bg-danger/10 text-danger text-[9px] font-bold animate-pulse"
                          >
                            Sure?
                          </button>
                        ) : (
                          <button
                            onClick={() => setConfirmDelete(holding.id)}
                            className="w-7 h-7 rounded-lg hover:bg-danger/10 text-muted hover:text-danger transition-all flex items-center justify-center"
                          >
                            <Trash2 size={11} />
                          </button>
                        )}
                      </div>
                    </td>
                  </motion.tr>
                );
              })}
            </AnimatePresence>
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-between">
          <span className="text-[10px] text-muted-foreground">
            Showing {(page - 1) * ITEMS_PER_PAGE + 1}–{Math.min(page * ITEMS_PER_PAGE, processed.length)} of {processed.length}
          </span>
          <div className="flex items-center gap-1">
            <button
              onClick={() => setPage(Math.max(1, page - 1))}
              disabled={page === 1}
              className="w-7 h-7 rounded-lg border border-border hover:bg-white/5 text-muted disabled:opacity-30 flex items-center justify-center transition-all"
            >
              <ChevronLeft size={12} />
            </button>
            {Array.from({ length: Math.min(totalPages, 7) }, (_, i) => {
              let pageNum: number;
              if (totalPages <= 7) {
                pageNum = i + 1;
              } else if (page <= 4) {
                pageNum = i + 1;
              } else if (page >= totalPages - 3) {
                pageNum = totalPages - 6 + i;
              } else {
                pageNum = page - 3 + i;
              }
              return (
                <button
                  key={pageNum}
                  onClick={() => setPage(pageNum)}
                  className={`w-7 h-7 rounded-lg text-[10px] font-semibold transition-all ${
                    page === pageNum
                      ? "bg-primary/10 text-primary border border-primary/20"
                      : "border border-border text-muted hover:bg-white/5"
                  }`}
                >
                  {pageNum}
                </button>
              );
            })}
            <button
              onClick={() => setPage(Math.min(totalPages, page + 1))}
              disabled={page === totalPages}
              className="w-7 h-7 rounded-lg border border-border hover:bg-white/5 text-muted disabled:opacity-30 flex items-center justify-center transition-all"
            >
              <ChevronRight size={12} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
