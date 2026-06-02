"use client";

import { useState, useMemo } from "react";
import { motion } from "framer-motion";
import { BarChart3, TrendingUp, TrendingDown, Search } from "lucide-react";
import { clsx } from "clsx";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/Card";
import type { HeatmapData } from "@/services/market-types";

export function MarketHeatmap({ data, loading }: { data: HeatmapData | null; loading: boolean }) {
  const [sectorFilter, setSectorFilter] = useState<string>("All");
  const [search, setSearch] = useState("");

  const sectors = useMemo(() => {
    if (!data) return [];
    const all = Array.from(new Set(data.stocks.map(s => s.sector)));
    return ["All", ...all];
  }, [data]);

  const filtered = useMemo(() => {
    if (!data) return [];
    let stocks = data.stocks;
    if (sectorFilter !== "All") stocks = stocks.filter(s => s.sector === sectorFilter);
    if (search.trim()) stocks = stocks.filter(s => s.symbol.toLowerCase().includes(search.toLowerCase()));
    return stocks;
  }, [data, sectorFilter, search]);

  if (loading || !data) {
    return <Card><CardHeader><CardTitle><div className="flex items-center gap-2"><BarChart3 size={16} className="text-primary" />Market Heatmap</div></CardTitle></CardHeader><CardContent><div className="h-64 bg-border/30 rounded-xl animate-pulse" /></CardContent></Card>;
  }

  const maxAbs = Math.max(...data.stocks.map(s => Math.abs(s.change_percent)), 1);

  return (
    <Card>
      <CardHeader>
        <CardTitle><div className="flex items-center gap-2"><BarChart3 size={16} className="text-primary" />Market Heatmap</div></CardTitle>
      </CardHeader>
      <CardContent>
        <div className="flex flex-wrap items-center gap-2 mb-3">
          <div className="flex flex-wrap gap-1.5">
            {sectors.map(s => (
              <button key={s} onClick={() => setSectorFilter(s)}
                className={clsx("text-[9px] font-semibold px-2 py-1 rounded-lg border transition-all", sectorFilter === s ? "bg-primary/10 border-primary/20 text-primary" : "bg-transparent border-border text-muted hover:text-foreground")}
              >{s}</button>
            ))}
          </div>
          <div className="relative ml-auto">
            <Search size={10} className="absolute left-2 top-1/2 -translate-y-1/2 text-muted" />
            <input
              type="text" value={search} onChange={e => setSearch(e.target.value)}
              placeholder="Search..." className="w-24 h-7 text-[10px] bg-card border border-border rounded-lg pl-6 pr-2 text-foreground outline-none placeholder:text-muted"
            />
          </div>
        </div>
        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-8 xl:grid-cols-10 gap-1">
          {filtered.slice(0, 50).map((stock, i) => {
            const intensity = Math.abs(stock.change_percent) / maxAbs;
            const isUp = stock.change_percent >= 0;
            return (
              <motion.div
                key={`${stock.symbol}-${i}`}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: i * 0.01 }}
                className={clsx(
                  "relative p-1.5 rounded-lg border transition-all hover:scale-[1.08] cursor-default",
                  isUp ? "border-success/20" : "border-danger/20",
                )}
                style={{
                  backgroundColor: isUp
                    ? `rgba(0, 255, 156, ${0.04 + intensity * 0.2})`
                    : `rgba(255, 77, 77, ${0.04 + intensity * 0.2})`,
                }}
              >
                <div className="text-[8px] font-bold text-foreground leading-tight truncate">{stock.symbol}</div>
                <div className="flex items-center gap-0.5">
                  {isUp ? <TrendingUp size={6} className="text-success" /> : <TrendingDown size={6} className="text-danger" />}
                  <span className={clsx("text-[8px] font-bold font-mono", isUp ? "text-success" : "text-danger")}>{isUp ? "+" : ""}{stock.change_percent.toFixed(1)}%</span>
                </div>
              </motion.div>
            );
          })}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-4">
          <div className="rounded-xl border border-border bg-card/40 p-2.5">
            <h4 className="text-[9px] font-semibold text-muted uppercase tracking-wider mb-1.5">Top Gainers</h4>
            {data.top_gainers.slice(0, 3).map((s, i) => (
              <div key={`${s.symbol}-${i}`} className="flex items-center justify-between py-0.5">
                <span className="text-[10px] font-semibold text-foreground">{s.symbol}</span>
                <span className="text-[10px] font-bold text-success font-mono">+{s.change_percent.toFixed(1)}%</span>
              </div>
            ))}
          </div>
          <div className="rounded-xl border border-border bg-card/40 p-2.5">
            <h4 className="text-[9px] font-semibold text-muted uppercase tracking-wider mb-1.5">Top Losers</h4>
            {data.top_losers.slice(0, 3).map((s, i) => (
              <div key={`${s.symbol}-${i}`} className="flex items-center justify-between py-0.5">
                <span className="text-[10px] font-semibold text-foreground">{s.symbol}</span>
                <span className="text-[10px] font-bold text-danger font-mono">{s.change_percent.toFixed(1)}%</span>
              </div>
            ))}
          </div>
          <div className="rounded-xl border border-border bg-card/40 p-2.5">
            <h4 className="text-[9px] font-semibold text-muted uppercase tracking-wider mb-1.5">Volume Leaders</h4>
            {data.volume_leaders.slice(0, 3).map((s, i) => (
              <div key={`${s.symbol}-${i}`} className="flex items-center justify-between py-0.5">
                <span className="text-[10px] font-semibold text-foreground">{s.symbol}</span>
                <span className="text-[10px] font-mono text-muted">{(s.volume / 100000).toFixed(1)}L</span>
              </div>
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
