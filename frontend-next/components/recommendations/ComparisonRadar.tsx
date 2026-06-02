"use client";

import { useMemo } from "react";
import {
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  Tooltip,
  ResponsiveContainer,
  PolarGridProps,
} from "recharts";
import { motion } from "framer-motion";
import { clsx } from "clsx";

interface ComparisonRadarProps {
  metricsA: number[];
  metricsB: number[];
  labels: string[];
  symbolA: string;
  symbolB: string;
}

interface RadarDataPoint {
  metric: string;
  [key: string]: string | number;
}

function CustomTooltip({ active, payload, label }: { active?: boolean; payload?: Array<{ dataKey: string; name: string; value: number; color: string }>; label?: string }) {
  if (!active || !payload || !payload.length) return null;
  return (
    <div className="bg-card/95 backdrop-blur-xl border border-primary/20 rounded-xl px-4 py-3 shadow-2xl shadow-black/50 text-xs">
      <p className="font-bold text-foreground mb-2 text-sm">{label}</p>
      <div className="space-y-1.5">
        {payload.map((entry) => (
          <div key={entry.dataKey} className="flex items-center gap-2.5">
            <span
              className="w-2.5 h-2.5 rounded-full"
              style={{ backgroundColor: entry.color, boxShadow: `0 0 8px ${entry.color}` }}
            />
            <span className="text-muted-foreground">{entry.name}:</span>
            <span className="font-bold text-foreground">{entry.value}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function PolarGridWithGlow(props: PolarGridProps) {
  return (
    <g>
      <PolarGrid {...props} gridType="polygon" />
      <PolarGrid
        {...props}
        gridType="polygon"
        stroke="var(--primary)"
        strokeOpacity={0.06}
        strokeWidth={2}
      />
    </g>
  );
}

export default function ComparisonRadar({
  metricsA,
  metricsB,
  labels,
  symbolA,
  symbolB,
}: ComparisonRadarProps) {
  const data: RadarDataPoint[] = useMemo(
    () =>
      labels.map((label, i) => ({
        metric: label,
        [symbolA]: metricsA[i],
        [symbolB]: metricsB[i],
      })),
    [labels, metricsA, metricsB, symbolA, symbolB]
  );

  const maxVal = useMemo(
    () => Math.max(100, ...metricsA, ...metricsB),
    [metricsA, metricsB]
  );

  const winnerA = useMemo(() => {
    let score = 0;
    for (let i = 0; i < metricsA.length; i++) {
      if (metricsA[i] > metricsB[i]) score++;
      else if (metricsA[i] < metricsB[i]) score--;
    }
    return score > 0;
  }, [metricsA, metricsB]);

  if (!data?.length || labels.length === 0) {
    return (
      <div className="flex items-center justify-center min-h-[500px] rounded-xl bg-card border border-border">
        <p className="text-xs text-muted-foreground">No comparison data available</p>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.92, y: 10 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ duration: 0.6, ease: "easeOut" }}
      className="w-full relative"
    >
      <div className="absolute inset-0 bg-glow-cyan rounded-2xl pointer-events-none" />
      <div className="absolute -top-6 -left-6 w-32 h-32 bg-primary/5 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-6 -right-6 w-32 h-32 bg-success/5 rounded-full blur-3xl pointer-events-none" />

      <div className="flex items-center justify-center gap-6 mb-2 text-[11px] font-semibold">
        <div className={clsx(
          "flex items-center gap-1.5 px-3 py-1 rounded-lg border transition-all",
          winnerA
            ? "text-primary border-primary/30 bg-primary/5 shadow-[0_0_12px_rgba(0,229,255,0.1)]"
            : "text-muted-foreground border-border/30"
        )}>
          <div className={clsx(
            "w-2 h-2 rounded-full",
            winnerA ? "bg-primary shadow-[0_0_6px_var(--primary)]" : "bg-border"
          )} />
          {symbolA}
          {winnerA && <span className="text-[9px] text-primary ml-1">LEADING</span>}
        </div>
        <span className="text-muted-foreground text-[10px]">VS</span>
        <div className={clsx(
          "flex items-center gap-1.5 px-3 py-1 rounded-lg border transition-all",
          !winnerA
            ? "text-success border-success/30 bg-success/5 shadow-[0_0_12px_rgba(0,255,156,0.1)]"
            : "text-muted-foreground border-border/30"
        )}>
          <div className={clsx(
            "w-2 h-2 rounded-full",
            !winnerA ? "bg-success shadow-[0_0_6px_var(--success)]" : "bg-border"
          )} />
          {symbolB}
          {!winnerA && <span className="text-[9px] text-success ml-1">LEADING</span>}
        </div>
      </div>

      <div className="w-full min-h-[500px]">
        <ResponsiveContainer width="100%" height={500}>
          <RadarChart
            data={data}
            cx="50%"
            cy="50%"
            outerRadius="80%"
          >
            <PolarGridWithGlow
              gridType="polygon"
              stroke="var(--border)"
              strokeOpacity={0.2}
            />

            <PolarAngleAxis
              dataKey="metric"
              tick={{
                fill: "var(--muted-foreground)",
                fontSize: 12,
                fontWeight: 600,
              }}
              tickLine={false}
              axisLine={false}
            />

            <PolarRadiusAxis
              angle={90}
              domain={[0, maxVal]}
              tick={false}
              axisLine={false}
            />

            <Tooltip content={<CustomTooltip />} />

            <defs>
              <radialGradient id="radarGradA" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="var(--primary)" stopOpacity={0.45} />
                <stop offset="60%" stopColor="var(--primary)" stopOpacity={0.15} />
                <stop offset="100%" stopColor="var(--primary)" stopOpacity={0.02} />
              </radialGradient>
              <radialGradient id="radarGradB" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="var(--success)" stopOpacity={0.45} />
                <stop offset="60%" stopColor="var(--success)" stopOpacity={0.15} />
                <stop offset="100%" stopColor="var(--success)" stopOpacity={0.02} />
              </radialGradient>

              <linearGradient id="radarLineGradA" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="var(--primary)" stopOpacity={1} />
                <stop offset="100%" stopColor="var(--cyan)" stopOpacity={0.6} />
              </linearGradient>
              <linearGradient id="radarLineGradB" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="var(--success)" stopOpacity={1} />
                <stop offset="100%" stopColor="var(--emerald)" stopOpacity={0.6} />
              </linearGradient>

              <filter id="glowA">
                <feGaussianBlur stdDeviation="4" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
              <filter id="glowAStrong">
                <feGaussianBlur stdDeviation="8" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
              <filter id="glowB">
                <feGaussianBlur stdDeviation="4" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
              <filter id="glowBStrong">
                <feGaussianBlur stdDeviation="8" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            <Radar
              name={symbolA}
              dataKey={symbolA}
              stroke="url(#radarLineGradA)"
              strokeWidth={winnerA ? 2.5 : 1.5}
              fill="url(#radarGradA)"
              fillOpacity={0.5}
              animationDuration={1000}
              animationEasing="ease-out"
              animationBegin={0}
              filter={winnerA ? "url(#glowAStrong)" : undefined}
              dot={{
                r: winnerA ? 4 : 3,
                fill: "var(--primary)",
                stroke: "var(--background)",
                strokeWidth: 2,
                filter: "url(#glowA)",
              }}
              activeDot={{
                r: 6,
                fill: "var(--primary)",
                stroke: "var(--background)",
                strokeWidth: 2,
                filter: "url(#glowAStrong)",
              }}
            />

            <Radar
              name={symbolB}
              dataKey={symbolB}
              stroke="url(#radarLineGradB)"
              strokeWidth={!winnerA ? 2.5 : 1.5}
              fill="url(#radarGradB)"
              fillOpacity={0.5}
              animationDuration={1000}
              animationEasing="ease-out"
              animationBegin={200}
              filter={!winnerA ? "url(#glowBStrong)" : undefined}
              dot={{
                r: !winnerA ? 4 : 3,
                fill: "var(--success)",
                stroke: "var(--background)",
                strokeWidth: 2,
                filter: "url(#glowB)",
              }}
              activeDot={{
                r: 6,
                fill: "var(--success)",
                stroke: "var(--background)",
                strokeWidth: 2,
                filter: "url(#glowBStrong)",
              }}
            />
          </RadarChart>
        </ResponsiveContainer>
      </div>
    </motion.div>
  );
}
