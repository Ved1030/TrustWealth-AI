"use client";

import { motion } from "framer-motion";
import { AlertTriangle, Zap, TrendingDown, Activity } from "lucide-react";
import type { CrashProbabilityData } from "@/types/risk";

interface Props {
  data: CrashProbabilityData | null;
  loading: boolean;
}

function DangerGauge({ value, label, max = 100, color }: { value: number; label: string; max?: number; color: string }) {
  const pct = Math.min(value, max) / max * 100;
  const barColor = pct > 60 ? "var(--red)" : pct > 30 ? "var(--amber)" : "var(--emerald)";

  return (
    <div className="flex flex-col items-center gap-3 p-4 rounded-xl bg-deep border border-border/50">
      <svg width="100" height="100" viewBox="0 0 100 100">
        <motion.circle
          cx="50" cy="50" r="42"
          fill="none" stroke="rgba(255,255,255,0.05)"
          strokeWidth="8"
        />
        <motion.path
          d={describeArc(50, 50, 42, 180, 180 + (pct / 100) * 180)}
          fill="none" stroke={barColor}
          strokeWidth="8" strokeLinecap="round"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 1.5, ease: "easeOut" }}
          className="drop-shadow-[0_0_6px_var(--tw-shadow-color)]"
          style={{ "--tw-shadow-color": barColor } as React.CSSProperties}
        />
        <text x="50" y="46" textAnchor="middle" fill="#F8FAFC" fontSize="22" fontWeight="bold" fontFamily="JetBrains Mono, monospace">
          {Math.round(value)}
        </text>
        <text x="50" y="62" textAnchor="middle" fill="#64748B" fontSize="9" fontFamily="sans-serif">%</text>
      </svg>
      <span className="text-xs text-muted-foreground uppercase tracking-widest font-medium text-center">{label}</span>
    </div>
  );
}

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = (angleDeg - 180) * Math.PI / 180;
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
}

function describeArc(cx: number, cy: number, r: number, startAngle: number, endAngle: number) {
  const start = polarToCartesian(cx, cy, r, endAngle);
  const end = polarToCartesian(cx, cy, r, startAngle);
  const largeArcFlag = endAngle - startAngle > 180 ? 1 : 0;
  return `M ${start.x} ${start.y} A ${r} ${r} 0 ${largeArcFlag} 0 ${end.x} ${end.y}`;
}

export default function CrashProbabilityEngine({ data, loading }: Props) {
  if (loading) {
    return (
      <div className="rounded-2xl border border-border bg-card p-6">
        <div className="animate-pulse space-y-3">
          <div className="h-6 w-48 bg-deep rounded" />
          <div className="h-4 w-56 bg-deep rounded" />
          <div className="grid grid-cols-2 gap-3 mt-4">
            {[...Array(4)].map((_, i) => <div key={i} className="h-28 bg-deep rounded-xl" />)}
          </div>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="rounded-2xl border border-border bg-card p-6 text-center">
        <AlertTriangle className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
        <p className="text-sm text-muted-foreground">Crash probability data unavailable</p>
      </div>
    );
  }

  const volAccel = data.vol_ratio;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.15 }}
      className="relative overflow-hidden rounded-2xl border border-border bg-card"
    >
      <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-red-500/30 to-transparent" />
      <div className="p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-red-500/20 to-rose-500/20 border border-red-500/20 flex items-center justify-center">
              <Zap className="w-5 h-5 text-red-400" />
            </div>
            <div>
              <h3 className="text-base font-bold text-foreground">AI Crash Probability Engine</h3>
              <p className="text-xs text-muted-foreground">Real-time market crash intelligence</p>
            </div>
          </div>
          {data["7d"] > 30 && (
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-red-500/10 border border-red-500/20">
              <AlertTriangle className="w-3 h-3 text-red-400" />
              <span className="text-[10px] font-bold text-red-400">HIGH RISK</span>
            </div>
          )}
        </div>

        <div className="grid grid-cols-2 gap-3 mb-4">
          <DangerGauge value={data["7d"]} label="7-Day Crash" color="var(--red)" />
          <DangerGauge value={data["30d"]} label="30-Day Correction" color="var(--amber)" />
          <DangerGauge value={data.tail_risk} label="Black Swan" color="var(--purple)" />
          <DangerGauge value={Math.min(100, Math.round(volAccel * 50))} label="Volatility Accel." color="var(--pink)" />
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-deep border border-border/50">
            <Activity className="w-3.5 h-3.5 text-cyan-400" />
            <span className="text-[10px] text-muted-foreground">Instability</span>
            <span className="text-[10px] font-bold font-mono text-cyan-400 ml-auto">
              {Math.min(100, Math.round(data.vol_ratio * 40))}%
            </span>
          </div>
          <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-deep border border-border/50">
            <TrendingDown className="w-3.5 h-3.5 text-amber-400" />
            <span className="text-[10px] text-muted-foreground">Vol Ratio</span>
            <span className="text-[10px] font-bold font-mono text-amber-400 ml-auto">
              {data.vol_ratio.toFixed(2)}x
            </span>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
