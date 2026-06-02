"use client";

import { motion } from "framer-motion";
import { AlertTriangle, PieChart, TrendingUp, Layers, Globe, DollarSign } from "lucide-react";
import { Cell, PieChart as RePie, Pie, ResponsiveContainer, Tooltip } from "recharts";
import type { ExposureData } from "@/types/risk";

interface Props {
  data: ExposureData | null;
  loading: boolean;
}

export default function ExposureBattlefield({ data, loading }: Props) {
  if (loading) {
    return (
      <div className="rounded-2xl border border-border bg-card p-6">
        <div className="animate-pulse space-y-3">
          <div className="h-6 w-48 bg-deep rounded" />
          <div className="h-4 w-64 bg-deep rounded" />
          <div className="h-48 bg-deep rounded-xl mt-4" />
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="rounded-2xl border border-border bg-card p-6 text-center">
        <Layers className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
        <p className="text-sm text-muted-foreground">Exposure data unavailable</p>
      </div>
    );
  }

  const sectorColors = [
    "#FF4D4D", "#FFC857", "#00FF9C", "#00E5FF", "#818CF8",
    "#F472B6", "#FF8C00", "#22D3EE", "#A78BFA", "#34D399",
  ];

  const sectorData = Object.entries(data.sector_exposure).map(([name, value], i) => ({
    name,
    value,
    color: sectorColors[i % sectorColors.length],
  }));

  const getConcentrationLabel = (hhi: number) => {
    if (hhi > 40) return { label: "Highly Concentrated", color: "text-red-400" };
    if (hhi > 20) return { label: "Moderate", color: "text-amber-400" };
    return { label: "Well Diversified", color: "text-emerald-400" };
  };

  const conc = getConcentrationLabel(data.concentration.hhi);

  const topHoldings = data.holdings
    .sort((a, b) => b.weight - a.weight)
    .slice(0, 5);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.1 }}
      className="relative overflow-hidden rounded-2xl border border-border bg-card"
    >
      <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-amber-500/30 to-transparent" />
      <div className="p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-500/20 to-red-500/20 border border-amber-500/20 flex items-center justify-center">
              <Layers className="w-5 h-5 text-amber-400" />
            </div>
            <div>
              <h3 className="text-base font-bold text-foreground">Portfolio Exposure Battlefield</h3>
              <p className="text-xs text-muted-foreground">Sector & concentration intelligence</p>
            </div>
          </div>
          <div className="px-2.5 py-1 rounded-lg bg-card border border-border">
            <span className="text-[10px] font-mono font-bold" style={{ color: data.concentration.hhi > 40 ? "var(--red)" : data.concentration.hhi > 20 ? "var(--amber)" : "var(--emerald)" }}>
              HHI: {data.concentration.hhi}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div>
            <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">Sector Overexposure</h4>
            <div className="h-44">
              <ResponsiveContainer width="100%" height="100%">
                <RePie>
                  <Pie data={sectorData} cx="50%" cy="50%" innerRadius={45} outerRadius={70} paddingAngle={2} dataKey="value">
                    {sectorData.map((entry, i) => (
                      <Cell key={i} fill={entry.color} stroke="none" />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{ background: "#0B1120", border: "1px solid #1E293B", borderRadius: 8 }}
                    itemStyle={{ color: "#F8FAFC" }}
                    formatter={(value: any) => [`${value ?? 0}%`, "Exposure"]}
                  />
                </RePie>
              </ResponsiveContainer>
            </div>
            <div className="flex flex-wrap gap-2 mt-2">
              {sectorData.map((s, i) => (
                <div key={i} className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full" style={{ background: s.color }} />
                  <span className="text-[10px] text-muted-foreground">{s.name} <span className="font-mono font-bold text-foreground">{s.value}%</span></span>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">Concentration Clusters</h4>
              <div className="space-y-2">
                <div className="flex items-center justify-between px-3 py-2 rounded-lg bg-deep border border-border/50">
                  <span className="text-xs text-muted-foreground">Top Holding</span>
                  <span className="text-xs font-bold font-mono" style={{ color: data.concentration.top_holding > 25 ? "var(--red)" : "var(--amber)" }}>
                    {data.concentration.top_holding}%
                  </span>
                </div>
                <div className="flex items-center justify-between px-3 py-2 rounded-lg bg-deep border border-border/50">
                  <span className="text-xs text-muted-foreground">Top 3 Holdings</span>
                  <span className="text-xs font-bold font-mono" style={{ color: data.concentration.top3 > 50 ? "var(--red)" : "var(--amber)" }}>
                    {data.concentration.top3}%
                  </span>
                </div>
                <div className="flex items-center justify-between px-3 py-2 rounded-lg bg-deep border border-border/50">
                  <span className="text-xs text-muted-foreground">Effective N</span>
                  <span className="text-xs font-bold font-mono text-cyan-400">{data.concentration.effective_n}</span>
                </div>
                <div className="flex items-center justify-between px-3 py-2 rounded-lg bg-deep border border-border/50">
                  <span className="text-xs text-muted-foreground">Status</span>
                  <span className={`text-xs font-bold ${conc.color}`}>{conc.label}</span>
                </div>
              </div>
            </div>

            <div>
              <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">High-Risk Holdings</h4>
              <div className="space-y-1.5">
                {topHoldings.map((h, i) => (
                  <div key={i} className="flex items-center justify-between px-3 py-1.5 rounded-lg bg-deep/50 border border-border/30">
                    <div className="flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full" style={{ background: sectorColors[i % sectorColors.length] }} />
                      <span className="text-xs text-foreground font-medium">{h.symbol}</span>
                      <span className="text-[10px] text-muted-foreground">{h.sector}</span>
                    </div>
                    <span className="text-xs font-mono font-bold" style={{ color: h.weight > 25 ? "var(--red)" : h.weight > 15 ? "var(--amber)" : "var(--muted-foreground)" }}>
                      {h.weight}%
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
