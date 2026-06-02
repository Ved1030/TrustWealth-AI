"use client";

import { useState, useMemo, useCallback } from "react";
import { motion } from "framer-motion";
import { GitCompare, ArrowRight, Search, ChevronDown, TrendingUp } from "lucide-react";
import { RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar, Tooltip, ResponsiveContainer } from "recharts";
import { clsx } from "clsx";
import type { TrustComparison, ComparisonMetric } from "@/types/trust";

interface StockOption {
  symbol: string;
  name: string;
}

const SAMPLE_STOCKS: StockOption[] = [
  { symbol: "TCS", name: "Tata Consultancy Services" },
  { symbol: "INFY", name: "Infosys" },
  { symbol: "RELIANCE", name: "Reliance Industries" },
  { symbol: "ONGC", name: "Oil & Natural Gas Corp" },
  { symbol: "HDFCBANK", name: "HDFC Bank" },
  { symbol: "ICICIBANK", name: "ICICI Bank" },
  { symbol: "ITC", name: "ITC Limited" },
  { symbol: "WIPRO", name: "Wipro" },
];

function CompareSelector({
  label, value, options, onSelect, exclude,
}: {
  label: string; value: string; options: StockOption[]; onSelect: (s: string) => void; exclude?: string;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const filtered = options.filter(o => o.symbol !== exclude && (!query || o.symbol.toUpperCase().includes(query.toUpperCase()) || o.name.toUpperCase().includes(query.toUpperCase())));
  const selected = options.find(o => o.symbol === value);
  return (
    <div className="relative">
      <button onClick={() => setOpen(!open)} className="w-full flex items-center gap-2 px-3 py-2 rounded-xl border border-primary/20 bg-primary/5 text-left">
        {selected ? (
          <>
            <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-primary/20 to-primary/5 border border-primary/10 flex items-center justify-center text-[9px] font-bold text-primary shrink-0">{selected.symbol[0]}</div>
            <div className="min-w-0 flex-1">
              <span className="text-xs font-bold text-foreground block truncate">{selected.symbol}</span>
              <span className="text-[9px] text-muted-foreground block truncate">{selected.name}</span>
            </div>
          </>
        ) : (
          <span className="text-xs text-muted-foreground">{label}</span>
        )}
        <ChevronDown size={12} className={clsx("text-muted-foreground shrink-0 transition-transform", open && "rotate-180")} />
      </button>
      {open && (
        <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} className="absolute top-full mt-1 left-0 w-full bg-card border border-border rounded-xl shadow-2xl z-50 overflow-hidden">
          <div className="relative border-b border-border/50">
            <Search size={11} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input type="text" value={query} onChange={e => setQuery(e.target.value)} placeholder="Search..." className="w-full h-8 bg-transparent pl-8 pr-3 text-[11px] text-foreground placeholder-muted outline-none" />
          </div>
          <div className="max-h-52 overflow-y-auto">
            {filtered.map((o, i) => (
              <button key={`${o.symbol}-${i}`} onClick={() => { onSelect(o.symbol); setOpen(false); setQuery(""); }} className="w-full flex items-center gap-2 px-3 py-2 hover:bg-white/5 text-left">
                <div className="w-6 h-6 rounded bg-gradient-to-br from-primary/20 to-primary/5 border border-primary/10 flex items-center justify-center text-[8px] font-bold text-primary shrink-0">{o.symbol[0]}</div>
                <span className="text-[11px] font-semibold text-foreground">{o.symbol}</span>
                <span className="text-[9px] text-muted-foreground ml-auto truncate">{o.name}</span>
              </button>
            ))}
          </div>
        </motion.div>
      )}
    </div>
  );
}

export function TrustComparisonTerminal({ comparison, onCompare, stocks, loading, error }: { comparison?: TrustComparison; onCompare: (a: string, b: string) => void; stocks?: StockOption[]; loading?: boolean; error?: string }) {
  const options = stocks && stocks.length > 0 ? stocks : SAMPLE_STOCKS;
  const [symbolA, setSymbolA] = useState(options[0]?.symbol || "TCS");
  const [symbolB, setSymbolB] = useState(options[1]?.symbol || "INFY");

  const handleCompare = useCallback(() => {
    onCompare(symbolA, symbolB);
  }, [symbolA, symbolB, onCompare]);

  const radarData = useMemo(() => {
    if (!comparison) return [];
    return comparison.metrics.map(m => ({
      metric: m.label,
      [comparison.symbolA]: m.a,
      [comparison.symbolB]: m.b,
    }));
  }, [comparison]);

  return (
    <div className="rounded-2xl border border-border glass overflow-hidden">
      <div className="px-5 pt-4 pb-3 border-b border-border/50">
        <div className="flex items-center gap-2">
          <GitCompare size={16} className="text-primary" />
          <h3 className="text-sm font-bold text-foreground">Trust Comparison Terminal</h3>
        </div>
      </div>
      <div className="p-5">
        <div className="grid grid-cols-[1fr_auto_1fr_auto] gap-3 items-center mb-5 max-w-2xl mx-auto">
          <CompareSelector label="Stock A" value={symbolA} options={options} onSelect={setSymbolA} exclude={symbolB} />
          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary/20 to-success/20 border border-border flex items-center justify-center">
            <span className="text-[11px] font-bold text-muted-foreground">VS</span>
          </div>
          <CompareSelector label="Stock B" value={symbolB} options={options} onSelect={setSymbolB} exclude={symbolA} />
          <button onClick={handleCompare} disabled={loading} className="px-4 py-2 rounded-xl bg-primary/10 border border-primary/20 text-[11px] font-semibold text-primary hover:bg-primary/20 disabled:opacity-40 disabled:cursor-not-allowed transition-all flex items-center gap-1">
            <GitCompare size={12} /> {loading ? "Loading..." : "Compare"}
          </button>
        </div>

        {loading ? (
          <div className="py-12 text-center">
            <div className="w-7 h-7 rounded-full border-2 border-primary/30 border-t-primary animate-spin mx-auto mb-3" />
            <p className="text-xs text-muted-foreground">Fetching live comparison data from yfinance...</p>
          </div>
        ) : comparison ? (
          <div key={`${comparison.symbolA}-${comparison.symbolB}`} className="grid grid-cols-1 lg:grid-cols-[2fr_1fr] gap-5">
            <div>
              <div className="flex items-center justify-center gap-4 mb-2 text-[10px] font-semibold">
                <div className="flex items-center gap-1.5 px-2 py-1 rounded-lg border border-primary/30 bg-primary/5 text-primary">{comparison.symbolA}</div>
                <span className="text-muted-foreground">VS</span>
                <div className="flex items-center gap-1.5 px-2 py-1 rounded-lg border border-success/30 bg-success/5 text-success">{comparison.symbolB}</div>
              </div>
              <ResponsiveContainer width="100%" height={380}>
                <RadarChart key={`radar-${comparison.symbolA}-${comparison.symbolB}`} data={radarData} cx="50%" cy="50%" outerRadius="75%">
                  <PolarGrid stroke="var(--border)" strokeOpacity={0.2} />
                  <PolarAngleAxis dataKey="metric" tick={{ fill: "var(--muted-foreground)", fontSize: 10 }} tickLine={false} axisLine={false} />
                  <PolarRadiusAxis angle={90} domain={[0, 100]} tick={false} axisLine={false} />
                  <Tooltip content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    return (
                      <div className="glass-strong rounded-xl border border-border p-3 shadow-xl text-xs">
                        <p className="font-bold text-foreground mb-1">{payload[0]?.payload?.metric}</p>
                        {payload.map((e: any, i2) => (
                          <div key={`${e.name}-${i2}`} className="flex items-center gap-2">
                            <span className="w-2 h-2 rounded-full" style={{ backgroundColor: e.color }} />
                            <span className="text-muted-foreground">{e.name}:</span>
                            <span className="font-bold text-foreground">{e.value}</span>
                          </div>
                        ))}
                      </div>
                    );
                  }} />
                  <Radar name={comparison.symbolA} dataKey={comparison.symbolA} stroke="var(--primary)" strokeWidth={2} fill="var(--primary)" fillOpacity={0.15} dot={{ r: 3, fill: "var(--primary)" }} />
                  <Radar name={comparison.symbolB} dataKey={comparison.symbolB} stroke="var(--success)" strokeWidth={2} fill="var(--success)" fillOpacity={0.15} dot={{ r: 3, fill: "var(--success)" }} />
                </RadarChart>
              </ResponsiveContainer>
              <p className="text-[10px] text-center text-muted-foreground mt-2">{comparison.aiSummary}</p>
            </div>
            <div className="space-y-2">
              <p className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground mb-2">Metric Comparison</p>
              {comparison.metrics.map((m, i) => {
                const aWins = m.higherBetter ? m.a > m.b : m.a < m.b;
                return (
                  <motion.div
                    key={`${m.label}-${i}`}
                    initial={{ opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.03 }}
                    className="flex items-center gap-2 rounded-lg border border-border/40 bg-white/[0.01] px-3 py-2"
                  >
                    <span className="text-[10px] font-bold w-8 text-right font-mono" style={{ color: aWins ? "var(--primary)" : "var(--muted-foreground)" }}>{m.a}</span>
                    <div className="flex-1 h-1 bg-border rounded-full overflow-hidden">
                      <div className="flex h-full">
                        <div className="h-full bg-primary rounded-l-full transition-all" style={{ width: `${(m.a / Math.max(m.a, m.b)) * 50}%` }} />
                        <div className="h-full bg-success rounded-r-full transition-all" style={{ width: `${(m.b / Math.max(m.a, m.b)) * 50}%` }} />
                      </div>
                    </div>
                    <span className="text-[10px] font-bold w-8 font-mono" style={{ color: !aWins ? "var(--success)" : "var(--muted-foreground)" }}>{m.b}</span>
                    <span className="text-[8px] text-muted-foreground w-12 text-right">{m.label}</span>
                  </motion.div>
                );
              })}
              <div className="rounded-lg border border-success/20 bg-success/[0.03] p-3 mt-3">
                <p className="text-[10px] text-muted-foreground">AI Winner</p>
                <div className="flex items-center gap-1.5">
                  <TrendingUp size={14} className="text-success" />
                  <span className="text-sm font-bold text-success">{comparison.winner}</span>
                </div>
              </div>
            </div>
          </div>
        ) : error ? (
          <div className="py-12 text-center">
            <div className="w-10 h-10 rounded-full bg-destructive/10 border border-destructive/20 flex items-center justify-center mx-auto mb-3">
              <span className="text-destructive font-bold text-lg">!</span>
            </div>
            <p className="text-xs text-destructive/80 mb-1">Failed to load comparison</p>
            <p className="text-[10px] text-muted-foreground mb-3">{error}</p>
            <button onClick={handleCompare} className="px-3 py-1.5 rounded-lg bg-primary/10 border border-primary/20 text-[10px] font-semibold text-primary hover:bg-primary/20 transition-all">Try Again</button>
          </div>
        ) : (
          <div className="py-12 text-center">
            <GitCompare size={32} className="text-muted mx-auto mb-2" />
            <p className="text-sm text-muted-foreground">Select two stocks and click Compare</p>
          </div>
        )}
      </div>
    </div>
  );
}
