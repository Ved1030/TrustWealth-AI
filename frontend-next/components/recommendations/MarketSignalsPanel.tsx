"use client";

import { useMemo, useState, useEffect } from "react";
import { motion } from "framer-motion";
import {
  TrendingUp, TrendingDown, BarChart3, Gauge,
  Target, ArrowUpRight, ArrowDownRight, Minus,
  Activity, Zap, Shield, Flame,
} from "lucide-react";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, Cell, LabelList,
} from "recharts";
import { clsx } from "clsx";
import type { SignalItem } from "@/services/recommendations";

interface SectorSignal {
  sector: string;
  score: number;
  count: number;
  buys: number;
  sells: number;
  avgConfidence: number;
  status: "bullish" | "bearish" | "neutral";
  opportunityScore: number;
  riskScore: number;
  growthScore: number;
}

interface MarketSignalsPanelProps {
  recommendations: SignalItem[];
  loading?: boolean;
}

function computeSectorSignals(items: SignalItem[]): SectorSignal[] {
  const groups = new Map<string, { score: number; count: number; buys: number; sells: number; totalConf: number }>();

  for (const item of items) {
    const s = item.sector || "Other";
    if (!groups.has(s)) groups.set(s, { score: 0, count: 0, buys: 0, sells: 0, totalConf: 0 });

    const g = groups.get(s)!;
    g.count++;
    g.totalConf += item.confidence;

    // Weight: STRONG BUY=+2, BUY=+1, HOLD=0, SELL=-1
    const rec = item.recommendation?.toUpperCase() || "";      if (rec === "STRONG BUY") {
        g.score += 2 * (item.confidence / 100);
        g.buys++;
    } else if (rec === "BUY") {
      g.score += 1 * (item.confidence / 100);
      g.buys++;
    } else if (rec === "HOLD") {
      // neutral — score unchanged
    } else if (rec === "SELL" || rec === "REDUCE" || rec === "AVOID") {
      g.score -= 1 * (item.confidence / 100);
      g.sells++;
    }
  }

  // Compute additional per-sector scores for heatmap
  function computeSectorHeatmap(sector: string, g: { count: number; buys: number; sells: number; totalConf: number; score: number }): { opportunityScore: number; riskScore: number; growthScore: number } {
    // Opportunity score: buy ratio × avg confidence × upside potential
    const buyRatio = g.count > 0 ? g.buys / g.count : 0;
    const opportunityScore = Math.round(Math.min(100, (buyRatio * 60) + ((g.totalConf / g.count) * 0.3) + (g.buys > g.sells ? 20 : 0)));

    // Risk score: sell ratio + inverse confidence + volatility proxy
    const sellRatio = g.count > 0 ? g.sells / g.count : 0;
    const riskScore = Math.round(Math.min(100, (sellRatio * 60) + ((100 - (g.totalConf / g.count)) * 0.3) + (g.sells > g.buys ? 20 : 0)));

    // Growth score: net score normalized to 0-100 scale
    const growthScore = Math.round(Math.min(100, Math.max(0, ((g.score / g.count) * 30) + 50)));

    return { opportunityScore, riskScore, growthScore };
  }

  const sectors: SectorSignal[] = [];
  for (const [sector, g] of groups.entries()) {
    const avgScore = g.count > 0 ? g.score / g.count : 0;
    let status: "bullish" | "bearish" | "neutral" = "neutral";
    if (avgScore > 0.35) status = "bullish";
    else if (avgScore < -0.2) status = "bearish";

    const heat = computeSectorHeatmap(sector, g);

    sectors.push({
      sector,
      score: +avgScore.toFixed(2),
      count: g.count,
      buys: g.buys,
      sells: g.sells,
      avgConfidence: Math.round(g.totalConf / g.count),
      status,
      ...heat,
    });
  }

  sectors.sort((a, b) => b.score - a.score);
  return sectors;
}

export default function MarketSignalsPanel({ recommendations, loading }: MarketSignalsPanelProps) {
  // Compute sector signals
  const sectorSignals = useMemo(() => computeSectorSignals(recommendations), [recommendations]);

  // Top 3 most attractive stocks (highest confidence + upside)
  const mostAttractive = useMemo(() => {
    return [...recommendations]
      .filter((r) => {
        const rec = (r.recommendation?.toUpperCase() || "");
        return rec === "BUY" || rec === "STRONG BUY";
      })
      .sort((a, b) => (b.confidence * 0.6 + b.upside_potential * 0.4) - (a.confidence * 0.6 + a.upside_potential * 0.4))
      .slice(0, 5);
  }, [recommendations]);

  // Overvalued stocks (highest downside risk with SELL/REDUCE signals)
  const overvalued = useMemo(() => {
    const recs = recommendations.filter((r) => {
      const rec = (r.recommendation?.toUpperCase() || "");
      return rec === "SELL" || rec === "REDUCE" || rec === "AVOID" || rec === "HOLD";
    });
    if (recs.length === 0) {
      // Fallback to stocks with lowest upside / highest downside_risk
      return [...recommendations].sort((a, b) => b.downside_risk - a.downside_risk).slice(0, 3);
    }
    return recs.sort((a, b) => b.downside_risk - a.downside_risk).slice(0, 3);
  }, [recommendations]);

  // Undervalued stocks (highest upside with good confidence)
  const undervalued = useMemo(() => {
    return [...recommendations]
      .filter((r) => r.upside_potential > 10 && r.confidence > 60)
      .sort((a, b) => (b.upside_potential * 0.6 + b.confidence * 0.4) - (a.upside_potential * 0.6 + a.confidence * 0.4))
      .slice(0, 3);
  }, [recommendations]);

  const bullishSectors = sectorSignals.filter((s) => s.status === "bullish");
  const bearishSectors = sectorSignals.filter((s) => s.status === "bearish");

  // Chart data sorted by score descending for heatmap
  const heatmapData = useMemo(() => {
    return [...sectorSignals].sort((a, b) => b.score - a.score).map((s) => ({
      name: s.sector,
      score: s.score,
      count: s.count,
      buys: s.buys,
      sells: s.sells,
      confidence: s.avgConfidence,
      status: s.status,
      opportunityScore: s.opportunityScore,
      riskScore: s.riskScore,
      growthScore: s.growthScore,
    }));
  }, [sectorSignals]);

  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  // Debug logging — runs once per data change
  useEffect(() => {
    if (heatmapData.length > 0) {
      console.log("[MarketSignals] Heatmap data:", heatmapData.length, "sectors");
    }
  }, [heatmapData.length]);

  const getBarColor = (entry: typeof heatmapData[0]) => {
    if (entry.status === "bullish") return "var(--success)";
    if (entry.status === "bearish") return "var(--danger)";
    return "var(--warning)";
  };

  // Custom tooltip for heatmap
  const HeatmapTooltip = ({ active, payload }: any) => {
    if (!active || !payload?.length) return null;
    const d = payload[0].payload;
    const isPositive = d.score >= 0;
    return (
      <div className="bg-card border border-border rounded-lg shadow-xl px-3 py-2.5 text-[11px]">
        <div className="flex items-center gap-2 mb-1.5">
          <span className="font-bold text-foreground">{d.name}</span>
          <span className={clsx(
            "text-[9px] font-semibold px-1.5 py-0.5 rounded-full",
            d.status === "bullish" ? "text-success bg-success/10" :
            d.status === "bearish" ? "text-danger bg-danger/10" :
            "text-muted-foreground bg-white/5"
          )}>
            {d.status === "bullish" ? "Bullish" : d.status === "bearish" ? "Bearish" : "Neutral"}
          </span>
        </div>
        <div className="grid grid-cols-3 gap-x-4 gap-y-1">
          <div>
            <span className="text-muted-foreground">Score</span>
            <p className={clsx("font-bold font-mono", isPositive ? "text-success" : "text-danger")}>
              {isPositive ? "+" : ""}{d.score}
            </p>
          </div>
          <div>
            <span className="text-muted-foreground">Stocks</span>
            <p className="font-bold font-mono text-foreground">{d.count}</p>
          </div>
          <div>
            <span className="text-muted-foreground">Confidence</span>
            <p className="font-bold font-mono text-foreground">{d.confidence}%</p>
          </div>
          <div>
            <span className="text-muted-foreground">Buys</span>
            <p className="font-bold font-mono text-success">{d.buys}</p>
          </div>
          <div>
            <span className="text-muted-foreground">Sells</span>
            <p className="font-bold font-mono text-danger">{d.sells}</p>
          </div>
          <div>
            <span className="text-muted-foreground">Opp.</span>
            <p className="font-bold font-mono text-foreground">{d.opportunityScore}</p>
          </div>
        </div>
        <div className="flex items-center gap-3 mt-1.5 pt-1.5 border-t border-border/30">
          <div className="flex items-center gap-1">
            <span className="text-[9px] text-muted-foreground">Risk:</span>
            <span className={clsx("text-[10px] font-bold font-mono", d.riskScore > 60 ? "text-danger" : d.riskScore > 30 ? "text-warning" : "text-success")}>{d.riskScore}</span>
          </div>
          <div className="flex items-center gap-1">
            <span className="text-[9px] text-muted-foreground">Growth:</span>
            <span className={clsx("text-[10px] font-bold font-mono", d.growthScore > 60 ? "text-success" : d.growthScore > 30 ? "text-warning" : "text-danger")}>{d.growthScore}</span>
          </div>
        </div>
      </div>
    );
  };

  if (loading && recommendations.length === 0) {
    return (
      <div className="rounded-xl bg-card border border-border p-4 animate-pulse space-y-3">
        <div className="h-5 w-40 bg-white/5 rounded" />
        <div className="grid grid-cols-2 gap-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-16 bg-white/5 rounded-lg" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-xl bg-card border border-border overflow-hidden">
      {/* Header */}
      <div className="p-3 border-b border-border/50 flex items-center gap-2">
        <Activity size={13} className="text-primary" />
        <span className="text-xs font-bold text-foreground">Market Signals</span>
        <div className="flex items-center gap-1.5 ml-auto">
          <div className={clsx(
            "w-1.5 h-1.5 rounded-full",
            sectorSignals.length > 0 ? "bg-success animate-pulse shadow-[0_0_6px_var(--success)]" : "bg-muted"
          )} />
          <span className="text-[9px] font-semibold text-muted-foreground tracking-wider uppercase">
            {bullishSectors.length} Bullish · {bearishSectors.length} Bearish
          </span>
        </div>
      </div>

      <div className="p-3 space-y-4">
        {/* Sector Signals */}
        {sectorSignals.length > 0 && (
          <div>
            <div className="flex items-center gap-1.5 mb-2">
              <BarChart3 size={11} className="text-muted-foreground" />
              <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Sector Sentiment</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {sectorSignals.slice(0, 6).map((s, i) => (
                <motion.div
                  key={s.sector}
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.05 }}
                  className={clsx(
                    "flex items-center gap-2 px-2.5 py-2 rounded-lg border",
                    s.status === "bullish" ? "bg-success/5 border-success/20" :
                    s.status === "bearish" ? "bg-danger/5 border-danger/20" :
                    "bg-white/[0.03] border-border/50"
                  )}
                >
                  <div className={clsx(
                    "w-7 h-7 rounded-lg flex items-center justify-center shrink-0",
                    s.status === "bullish" ? "bg-success/10 text-success" :
                    s.status === "bearish" ? "bg-danger/10 text-danger" :
                    "bg-white/5 text-muted-foreground"
                  )}>
                    {s.status === "bullish" ? <TrendingUp size={13} /> :
                     s.status === "bearish" ? <TrendingDown size={13} /> :
                     <Minus size={13} />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[11px] font-semibold text-foreground truncate">{s.sector}</span>
                      <span className={clsx(
                        "text-[9px] font-semibold px-1 py-0.5 rounded-full",
                        s.status === "bullish" ? "text-success bg-success/10" :
                        s.status === "bearish" ? "text-danger bg-danger/10" :
                        "text-muted-foreground bg-white/5"
                      )}>
                        {s.status === "bullish" ? "Bullish" : s.status === "bearish" ? "Bearish" : "Neutral"}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-[9px] text-muted-foreground mt-0.5">
                      <span>{s.count} stocks</span>
                      <span>·</span>
                      <span>{s.buys} buys</span>
                      {s.sells > 0 && <><span>·</span><span className="text-danger">{s.sells} sells</span></>}
                      <span>·</span>
                      <span>{s.avgConfidence}% conf</span>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className={clsx(
                      "text-[11px] font-bold font-mono",
                      s.score > 0 ? "text-success" : s.score < 0 ? "text-danger" : "text-muted-foreground"
                    )}>
                      {s.score > 0 ? "+" : ""}{s.score}
                    </span>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        )}

        {/* Sector Opportunity Heatmap */}
        {heatmapData.length > 0 && (
          <div>
            <div className="flex items-center gap-1.5 mb-2">
              <Flame size={11} className="text-muted-foreground" />
              <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Sector Opportunity Heatmap</span>
              <span className="text-[8px] text-muted-foreground ml-auto">Score →</span>
            </div>
            <div className="rounded-lg bg-white/[0.02] border border-border/50 p-2">
              <div className="w-full" style={{ minHeight: Math.max(180, heatmapData.length * 36) }}>
                <ResponsiveContainer width="100%" height={Math.max(180, heatmapData.length * 36)}>
                  <BarChart
                    data={heatmapData}
                    layout="vertical"
                    margin={{ top: 0, right: 8, left: 0, bottom: 0 }}
                    onMouseMove={(e: any) => {
                      if (e?.activeTooltipIndex !== undefined) setActiveIndex(e.activeTooltipIndex);
                    }}
                    onMouseLeave={() => setActiveIndex(null)}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" strokeOpacity={0.3} horizontal={false} />
                    <XAxis
                      type="number"
                      domain={[-2, 2]}
                      ticks={[-2, -1, 0, 1, 2]}
                      tick={{ fontSize: 9, fill: "var(--muted-foreground)" }}
                      axisLine={{ stroke: "var(--border)", strokeOpacity: 0.3 }}
                      tickLine={false}
                    />
                    <YAxis
                      type="category"
                      dataKey="name"
                      tick={{ fontSize: 9, fill: "var(--muted-foreground)" }}
                      axisLine={false}
                      tickLine={false}
                      width={80}
                    />
                    <Tooltip content={<HeatmapTooltip />} cursor={{ fill: "var(--border)", fillOpacity: 0.1 }} />
                    <Bar
                      dataKey="score"
                      radius={[0, 3, 3, 0]}
                      animationBegin={0}
                      animationDuration={800}
                      animationEasing="ease-out"
                    >
                      {heatmapData.map((entry, idx) => (
                        <Cell
                          key={entry.name}
                          fill={getBarColor(entry)}
                          fillOpacity={activeIndex === null || activeIndex === idx ? 0.85 : 0.35}
                          stroke={activeIndex === idx ? getBarColor(entry) : "transparent"}
                          strokeWidth={activeIndex === idx ? 1.5 : 0}
                          style={{ transition: "fill-opacity 0.2s, stroke 0.2s" }}
                        />
                      ))}
                    </Bar>
                    <LabelList
                      dataKey="score"
                      position="right"
                      style={{ fontSize: 10, fontFamily: "monospace", fontWeight: 600 }}
                      // eslint-disable-next-line @typescript-eslint/no-explicit-any
                      formatter={(value: any) => `${Number(value) > 0 ? "+" : ""}${Number(value).toFixed(1)}`}
                      fill="var(--muted-foreground)"
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        )}

        {/* Stock Opportunity Panel */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {/* Most Attractive Stocks */}
          <div className="rounded-lg bg-white/[0.02] border border-border/50 p-2.5">
            <div className="flex items-center gap-1.5 mb-2">
              <Target size={11} className="text-emerald-400" />
              <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Attractive</span>
            </div>
            {mostAttractive.length === 0 ? (
              <p className="text-[10px] text-muted-foreground italic">No strong buy signals yet</p>
            ) : (
              <div className="space-y-1.5">
                {mostAttractive.map((item) => (
                  <div key={item.symbol} className="flex items-center justify-between py-1 px-2 rounded-lg hover:bg-white/[0.03] transition-colors">
                    <div>
                      <span className="text-[11px] font-semibold text-foreground">{item.symbol}</span>
                      <span className="text-[9px] text-muted-foreground ml-1">{item.company_name}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={clsx(
                        "text-[10px] font-mono font-semibold",
                        item.upside_potential > 0 ? "text-success" : "text-danger"
                      )}>
                        {item.upside_potential > 0 ? "+" : ""}{item.upside_potential}%
                      </span>
                      <div className="flex items-center gap-1">
                        <Gauge size={9} className="text-primary" />
                        <span className="text-[9px] font-mono text-muted-foreground">{item.confidence}%</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Overvalued */}
          <div className="rounded-lg bg-white/[0.02] border border-border/50 p-2.5">
            <div className="flex items-center gap-1.5 mb-2">
              <Shield size={11} className="text-warning" />
              <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Overvalued</span>
            </div>
            {overvalued.length === 0 ? (
              <p className="text-[10px] text-muted-foreground italic">None identified</p>
            ) : (
              <div className="space-y-1.5">
                {overvalued.map((item) => (
                  <div key={item.symbol} className="flex items-center justify-between py-1 px-2 rounded-lg hover:bg-white/[0.03] transition-colors">
                    <div>
                      <span className="text-[11px] font-semibold text-foreground">{item.symbol}</span>
                      <span className="text-[9px] text-muted-foreground ml-1">{item.company_name}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-mono font-semibold text-danger">
                        -{item.downside_risk}%
                      </span>
                      <div className="flex items-center gap-1">
                        <Shield size={9} className="text-warning" />
                        <span className="text-[9px] font-mono text-muted-foreground">{item.risk_level}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Undervalued */}
          <div className="rounded-lg bg-white/[0.02] border border-border/50 p-2.5">
            <div className="flex items-center gap-1.5 mb-2">
              <Zap size={11} className="text-purple-400" />
              <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Undervalued</span>
            </div>
            {undervalued.length === 0 ? (
              <p className="text-[10px] text-muted-foreground italic">None identified</p>
            ) : (
              <div className="space-y-1.5">
                {undervalued.map((item) => (
                  <div key={item.symbol} className="flex items-center justify-between py-1 px-2 rounded-lg hover:bg-white/[0.03] transition-colors">
                    <div>
                      <span className="text-[11px] font-semibold text-foreground">{item.symbol}</span>
                      <span className="text-[9px] text-muted-foreground ml-1">{item.company_name}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={clsx(
                        "text-[10px] font-mono font-semibold",
                        item.upside_potential > 0 ? "text-success" : "text-danger"
                      )}>
                        +{item.upside_potential}%
                      </span>
                      <div className="flex items-center gap-1">
                        <ArrowUpRight size={9} className="text-success" />
                        <span className="text-[9px] font-mono text-muted-foreground">{item.confidence}%</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
