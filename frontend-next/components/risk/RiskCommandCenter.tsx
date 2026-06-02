"use client";

import { motion } from "framer-motion";
import { Shield, AlertTriangle, TrendingDown, Activity, Layers, Gauge, BarChart3 } from "lucide-react";
import type { CommandCenterData, CrashProbabilityData, ExposureData } from "@/types/risk";

interface Props {
  cc: CommandCenterData | null;
  crash: CrashProbabilityData | null;
  exposure: ExposureData | null;
  loading: boolean;
  error: string | null;
}

function CircularGauge({ value, max, label, color, size = 100 }: { value: number; max: number; label: string; color: string; size?: number }) {
  const r = size * 0.35;
  const cx = size / 2;
  const cy = size / 2;
  const circumference = 2 * Math.PI * r;
  const offset = circumference - (Math.min(value, max) / max) * circumference;

  return (
    <div className="flex flex-col items-center gap-1">
      <svg width={size} height={size} className="drop-shadow-lg">
        <circle cx={cx} cy={cy} r={r} fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth={6} />
        <motion.circle
          cx={cx} cy={cy} r={r} fill="none" stroke={color}
          strokeWidth={6} strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 1.5, ease: "easeOut" }}
          transform={`rotate(-90 ${cx} ${cy})`}
          className="drop-shadow-[0_0_6px_var(--tw-shadow-color)]"
          style={{ "--tw-shadow-color": color } as React.CSSProperties}
        />
        <text x={cx} y={cy - 4} textAnchor="middle" fill="#F8FAFC" fontSize={size * 0.16} fontWeight="bold" fontFamily="JetBrains Mono, monospace">
          {Math.round(value)}
        </text>
        <text x={cx} y={cy + size * 0.12} textAnchor="middle" fill="#64748B" fontSize={size * 0.07} fontFamily="sans-serif">
          / {max}
        </text>
      </svg>
      <span className="text-[10px] text-muted-foreground uppercase tracking-widest font-medium">{label}</span>
    </div>
  );
}

function AlertPulse({ level, label }: { level: "critical" | "high" | "moderate" | "low"; label: string }) {
  const colors = {
    critical: "bg-red-500 shadow-[0_0_12px_rgba(255,77,77,0.6)]",
    high: "bg-amber-500 shadow-[0_0_12px_rgba(255,200,87,0.6)]",
    moderate: "bg-cyan-400 shadow-[0_0_12px_rgba(0,229,255,0.4)]",
    low: "bg-emerald-400 shadow-[0_0_12px_rgba(0,255,156,0.4)]",
  };
  return (
    <div className="flex items-center gap-2">
      <span className={`relative flex h-2.5 w-2.5`}>
        <span className={`animate-ping-slow absolute inline-flex h-full w-full rounded-full opacity-75 ${colors[level]}`} />
        <span className={`relative inline-flex rounded-full h-2.5 w-2.5 ${colors[level]}`} />
      </span>
      <span className="text-xs font-medium text-muted-foreground">{label}</span>
    </div>
  );
}

export default function RiskCommandCenter({ cc, crash, exposure, loading, error }: Props) {
  if (loading) {
    return (
      <div className="rounded-2xl border border-border bg-deep p-8">
        <div className="animate-pulse space-y-4">
          <div className="h-8 w-64 bg-card rounded" />
          <div className="h-4 w-96 bg-card rounded" />
          <div className="grid grid-cols-4 gap-4 mt-6">
            {[...Array(4)].map((_, i) => <div key={i} className="h-32 bg-card rounded-2xl" />)}
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-2xl border border-red-500/30 bg-red-500/5 p-8 text-center">
        <AlertTriangle className="w-10 h-10 text-red-400 mx-auto mb-3" />
        <p className="text-red-400 font-medium">Risk data unavailable</p>
        <p className="text-sm text-muted-foreground mt-1">{error}</p>
      </div>
    );
  }

  if (!cc) return null;

  const vol = cc.volatility;
  const defScore = cc.defensive_score;
  const threatLevel = Math.min(100, Math.round((100 - defScore) * 1.2));
  const crashAlert = crash ? crash["7d"] : 0;
  const exposureLevel = exposure ? Math.min(100, Math.round(exposure.concentration.hhi * 1.5)) : 0;
  const stressLevel = Math.min(100, Math.round(vol * 1.5));
  const safetyIndex = cc.stability_score;

  const getThreatColor = (v: number) => v >= 70 ? "var(--red)" : v >= 40 ? "var(--amber)" : "var(--emerald)";
  const getAlertLevel = (v: number): "critical" | "high" | "moderate" | "low" =>
    v >= 70 ? "critical" : v >= 40 ? "high" : v >= 20 ? "moderate" : "low";

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="relative overflow-hidden rounded-2xl border border-border bg-deep before:absolute before:inset-0 before:bg-[radial-gradient(ellipse_at_top_right,rgba(255,77,77,0.05),transparent_70%)]"
    >
      <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-red-500/30 to-transparent" />

      <div className="relative p-6 lg:p-8">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-red-500/20 to-amber-500/20 border border-red-500/20 flex items-center justify-center">
              <Shield className="w-6 h-6 text-red-400" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-foreground tracking-tight">AI Risk Command Center</h2>
              <p className="text-sm text-muted-foreground">Real-time portfolio defense intelligence</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <AlertPulse level={getAlertLevel(threatLevel)} label={threatLevel >= 70 ? "CRITICAL" : threatLevel >= 40 ? "ELEVATED" : "NORMAL"} />
            <div className="hidden lg:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-card border border-border">
              <span className="text-xs text-muted-foreground">Risk Class:</span>
              <span className={`text-xs font-bold font-mono ${
                cc.risk_classification === "defensive" ? "text-emerald-400" :
                cc.risk_classification === "moderate" ? "text-amber-400" : "text-red-400"
              }`}>
                {cc.risk_classification.toUpperCase()}
              </span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-4 lg:gap-6">
          <CircularGauge value={threatLevel} max={100} label="Portfolio Threat" color={getThreatColor(threatLevel)} />
          <CircularGauge value={Math.min(100, Math.round(vol * 2))} max={100} label="Market Danger" color={vol > 25 ? "var(--red)" : vol > 15 ? "var(--amber)" : "var(--emerald)"} />
          <CircularGauge value={crashAlert} max={100} label="Crash Alert" color={crashAlert > 30 ? "var(--red)" : crashAlert > 15 ? "var(--amber)" : "var(--emerald)"} />
          <CircularGauge value={defScore} max={100} label="Defensive Strength" color={defScore >= 70 ? "var(--emerald)" : defScore >= 40 ? "var(--amber)" : "var(--red)"} />
          <CircularGauge value={exposureLevel} max={100} label="Exposure Level" color={exposureLevel > 60 ? "var(--red)" : exposureLevel > 30 ? "var(--amber)" : "var(--emerald)"} />
          <CircularGauge value={stressLevel} max={100} label="Stress Level" color={stressLevel > 60 ? "var(--red)" : stressLevel > 30 ? "var(--amber)" : "var(--emerald)"} />
          <CircularGauge value={safetyIndex} max={100} label="Capital Safety" color={safetyIndex >= 70 ? "var(--emerald)" : safetyIndex >= 40 ? "var(--amber)" : "var(--red)"} />
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-6">
          <MetricBadge icon={Activity} label="VaR (95%)" value={`${cc.var_95.historical}%`} color="var(--red)" />
          <MetricBadge icon={BarChart3} label="Beta" value={cc.beta.toFixed(2)} color={cc.beta > 1.2 ? "var(--red)" : cc.beta > 0.8 ? "var(--amber)" : "var(--emerald)"} />
          <MetricBadge icon={TrendingDown} label="Max Drawdown" value={`-${cc.max_drawdown}%`} color={cc.max_drawdown > 25 ? "var(--red)" : cc.max_drawdown > 15 ? "var(--amber)" : "var(--emerald)"} />
          <MetricBadge icon={Gauge} label="Sharpe Ratio" value={cc.sharpe_ratio.toFixed(2)} color={cc.sharpe_ratio > 1 ? "var(--emerald)" : cc.sharpe_ratio > 0 ? "var(--amber)" : "var(--red)"} />
        </div>
      </div>
    </motion.div>
  );
}

function MetricBadge({ icon: Icon, label, value, color }: { icon: React.ComponentType<{ className?: string; style?: React.CSSProperties }>; label: string; value: string; color: string }) {
  return (
    <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-card/50 border border-border/50">
      <Icon className="w-4 h-4 shrink-0" style={{ color }} />
      <span className="text-xs text-muted-foreground">{label}</span>
      <span className="text-xs font-bold font-mono ml-auto" style={{ color }}>{value}</span>
    </div>
  );
}
