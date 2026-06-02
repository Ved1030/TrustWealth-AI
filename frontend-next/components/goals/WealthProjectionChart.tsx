"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/Card";
import { TrendingUp } from "lucide-react";
import type { WealthProjection } from "@/types/goals";

const formatCurrency = (value: number) => {
  if (value >= 10000000) return `₹${(value / 10000000).toFixed(1)}Cr`;
  if (value >= 100000) return `₹${(value / 100000).toFixed(1)}L`;
  return `₹${(value / 1000).toFixed(0)}K`;
};

const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="glass-strong rounded-xl border border-border p-4 shadow-xl min-w-[200px]">
      <p className="text-xs font-mono text-muted-foreground mb-2">{label}</p>
      {payload.map((entry: any, i: number) => (
        <div key={i} className="flex items-center justify-between gap-4 text-xs">
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full" style={{ backgroundColor: entry.color }} />
            <span className="text-muted-foreground">{entry.name}</span>
          </span>
          <span className="font-semibold text-foreground font-mono">{formatCurrency(entry.value)}</span>
        </div>
      ))}
    </div>
  );
};

interface WealthProjectionChartProps {
  data: WealthProjection[];
  goalName: string;
  target: number;
}

export function WealthProjectionChart({ data, goalName, target }: WealthProjectionChartProps) {
  const [activeSeries, setActiveSeries] = useState<string[]>([]);

  if (!data?.length) return null;

  const toggleSeries = (series: string) => {
    setActiveSeries(prev =>
      prev.includes(series) ? prev.filter(s => s !== series) : [...prev, series]
    );
  };

  return (
    <Card className="overflow-hidden" glow>
      <CardHeader>
        <div className="flex items-center gap-2">
          <CardTitle>AI Wealth Projection — {goalName}</CardTitle>
        </div>
        <div className="flex items-center gap-2">
          <TrendingUp size={16} className="text-primary" />
          <span className="text-xs text-muted-foreground">Target: {formatCurrency(target)}</span>
        </div>
      </CardHeader>
      <CardContent>
        <div className="flex flex-wrap gap-2 mb-4">
          {[
            { key: "optimistic", label: "Optimistic", color: "#00FF9C" },
            { key: "realistic", label: "Realistic", color: "#00E5FF" },
            { key: "pessimistic", label: "Pessimistic", color: "#FF4D4D" },
            { key: "currentTrajectory", label: "Current", color: "#818CF8" },
            { key: "requiredTrajectory", label: "Required", color: "#FFC857" },
            { key: "inflationAdjusted", label: "Inflation Adjusted", color: "#F472B6" },
          ].map(s => (
            <button
              key={s.key}
              onClick={() => toggleSeries(s.key)}
              className={`px-3 py-1 text-[10px] font-mono rounded-lg border transition-all duration-200 ${
                activeSeries.includes(s.key)
                  ? "border-border/30 text-muted-foreground line-through opacity-50"
                  : "border-border/60 text-foreground hover:bg-white/[0.03]"
              }`}
              style={{ borderColor: activeSeries.includes(s.key) ? undefined : s.color + "40" }}
            >
              <span className="w-1.5 h-1.5 rounded-full inline-block mr-1.5" style={{ backgroundColor: s.color }} />
              {s.label}
            </button>
          ))}
        </div>
        <div className="h-[400px]">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="gradOptimistic" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#00FF9C" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#00FF9C" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="gradRealistic" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#00E5FF" stopOpacity={0.25} />
                  <stop offset="95%" stopColor="#00E5FF" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="gradPessimistic" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#FF4D4D" stopOpacity={0.2} />
                  <stop offset="95%" stopColor="#FF4D4D" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="gradCurrent" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#818CF8" stopOpacity={0.2} />
                  <stop offset="95%" stopColor="#818CF8" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="gradRequired" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#FFC857" stopOpacity={0.2} />
                  <stop offset="95%" stopColor="#FFC857" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="gradInflation" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#F472B6" stopOpacity={0.2} />
                  <stop offset="95%" stopColor="#F472B6" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
              <XAxis
                dataKey="year"
                stroke="var(--muted)"
                tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
                tickLine={false}
                axisLine={false}
              />
              <YAxis
                stroke="var(--muted)"
                tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
                tickFormatter={formatCurrency}
                tickLine={false}
                axisLine={false}
              />
              <Tooltip content={<CustomTooltip />} />
              <Legend
                content={({ payload }) => (
                  <div className="flex flex-wrap justify-center gap-4 mt-4">
                    {payload?.map((entry: any, i: number) => (
                      <span key={i} className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                        <span className="w-2 h-2 rounded-full" style={{ backgroundColor: entry.color }} />
                        {entry.value}
                      </span>
                    ))}
                  </div>
                )}
              />
              {!activeSeries.includes("optimistic") && (
                <Area type="monotone" dataKey="optimistic" name="Optimistic" stroke="#00FF9C" strokeWidth={2} fillOpacity={1} fill="url(#gradOptimistic)" dot={false} />
              )}
              {!activeSeries.includes("realistic") && (
                <Area type="monotone" dataKey="realistic" name="Realistic" stroke="#00E5FF" strokeWidth={2.5} fillOpacity={1} fill="url(#gradRealistic)" dot={false} />
              )}
              {!activeSeries.includes("pessimistic") && (
                <Area type="monotone" dataKey="pessimistic" name="Pessimistic" stroke="#FF4D4D" strokeWidth={2} fillOpacity={1} fill="url(#gradPessimistic)" dot={false} strokeDasharray="6 3" />
              )}
              {!activeSeries.includes("currentTrajectory") && (
                <Area type="monotone" dataKey="currentTrajectory" name="Current Trajectory" stroke="#818CF8" strokeWidth={2} fillOpacity={1} fill="url(#gradCurrent)" dot={false} strokeDasharray="4 4" />
              )}
              {!activeSeries.includes("requiredTrajectory") && (
                <Area type="monotone" dataKey="requiredTrajectory" name="Required Trajectory" stroke="#FFC857" strokeWidth={2} fillOpacity={1} fill="url(#gradRequired)" dot={false} />
              )}
              {!activeSeries.includes("inflationAdjusted") && (
                <Area type="monotone" dataKey="inflationAdjusted" name="Inflation Adjusted" stroke="#F472B6" strokeWidth={1.5} fillOpacity={1} fill="url(#gradInflation)" dot={false} strokeDasharray="2 2" />
              )}
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}
