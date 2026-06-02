"use client";

import { useMemo } from "react";
import { motion } from "framer-motion";
import { BrainCircuit, AlertTriangle, Zap } from "lucide-react";
import { clsx } from "clsx";
import { Badge } from "@/components/ui/Badge";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/Card";
import type { RegimeData, VolatilityData } from "@/services/market-types";

function FearGreedMeter({ value }: { value: number }) {
  const size = 140;
  const strokeWidth = 12;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.min(100, Math.max(0, value));
  return (
    <div className="flex flex-col items-center">
      <svg width={size} height={size} className="-rotate-90">
        <defs>
          <linearGradient id="fearGreedGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#FF4D4D" />
            <stop offset="25%" stopColor="#FF8C42" />
            <stop offset="50%" stopColor="#FFC857" />
            <stop offset="75%" stopColor="#00E5FF" />
            <stop offset="100%" stopColor="#00FF9C" />
          </linearGradient>
        </defs>
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="var(--border)" strokeWidth={strokeWidth} />
        <motion.circle
          cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="url(#fearGreedGrad)"
          strokeWidth={strokeWidth} strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: circumference - (clamped / 100) * circumference }}
          transition={{ duration: 1.5, ease: "easeOut" }}
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center" style={{ width: size, height: size }}>
        <div className="text-center">
          <div className="text-xl font-bold text-foreground font-mono">{Math.round(clamped)}</div>
          <div className="text-[9px] font-semibold text-muted uppercase tracking-wider">{clamped > 60 ? "Greed" : clamped < 40 ? "Fear" : "Neutral"}</div>
        </div>
      </div>
      <div className="flex items-center justify-between w-full mt-2 px-2">
        <span className="text-[8px] text-danger font-semibold">FEAR</span>
        <span className="text-[8px] text-success font-semibold">GREED</span>
      </div>
    </div>
  );
}

function RegimeCard({ regime }: { regime: RegimeData | null }) {
  if (!regime) return null;
  const colors: Record<string, string> = { BULL: "text-success", BEAR: "text-danger", SIDEWAYS: "text-warning", HIGH_VOLATILITY: "text-warning", RISK_ON: "text-success", RISK_OFF: "text-warning" };
  return (
    <div className="rounded-xl border border-border bg-card/40 p-4">
      <h4 className="text-[10px] font-semibold text-muted uppercase tracking-wider mb-3">Market Regime</h4>
      <div className={clsx("text-lg font-bold mb-1", colors[regime.regime] || "text-foreground")}>{regime.regime.replace(/_/g, " ")}</div>
      <div className="flex items-center gap-2 mb-3">
        <Badge variant="primary">{regime.confidence.toFixed(0)}% confidence</Badge>
        <span className="text-[10px] text-muted font-mono">VIX: {regime.vix.toFixed(1)}</span>
      </div>
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-[10px]">
          <span className="text-muted">Transition to Bull</span>
          <span className="font-mono text-success">{regime.transition_probability.to_bull.toFixed(0)}%</span>
        </div>
        <div className="flex items-center justify-between text-[10px]">
          <span className="text-muted">Transition to Bear</span>
          <span className="font-mono text-danger">{regime.transition_probability.to_bear.toFixed(0)}%</span>
        </div>
        <div className="flex items-center justify-between text-[10px]">
          <span className="text-muted">Remain Sideways</span>
          <span className="font-mono text-warning">{regime.transition_probability.to_sideways.toFixed(0)}%</span>
        </div>
      </div>
    </div>
  );
}

function VolatilityCard({ volatility }: { volatility: VolatilityData | null }) {
  if (!volatility) return null;
  return (
    <div className="rounded-xl border border-border bg-card/40 p-4">
      <h4 className="text-[10px] font-semibold text-muted uppercase tracking-wider mb-3">Volatility Center</h4>
      <div className="flex items-center gap-4 mb-3">
        <div>
          <div className="text-[10px] text-muted">India VIX</div>
          <div className={clsx("text-lg font-bold font-mono", volatility.india_vix > 25 ? "text-danger" : volatility.india_vix > 18 ? "text-warning" : "text-success")}>{volatility.india_vix.toFixed(1)}</div>
        </div>
        <div className="w-px h-8 bg-border" />
        <div>
          <div className="text-[10px] text-muted">Realized Vol</div>
          <div className="text-lg font-bold font-mono text-foreground">{volatility.realized_volatility.toFixed(1)}</div>
        </div>
        <div className="w-px h-8 bg-border" />
        <div>
          <div className="text-[10px] text-muted">Implied Vol</div>
          <div className="text-lg font-bold font-mono text-foreground">{volatility.implied_volatility.toFixed(1)}</div>
        </div>
      </div>
      <div className="flex items-center gap-2 mb-3">
        <Zap size={12} className="text-warning" />
        <span className="text-[10px] text-muted">{volatility.forecast}</span>
      </div>
      {volatility.risk_alerts.length > 0 && (
        <div className="space-y-1">
          {volatility.risk_alerts.slice(0, 3).map((a, i) => (
            <div key={i} className="flex items-center gap-1.5 px-2 py-1 rounded-lg bg-warning/5 border border-warning/10">
              <AlertTriangle size={8} className="text-warning shrink-0" />
              <span className="text-[9px] text-warning/80">{a.alert}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function AISentimentGauges({
  loading,
  regime,
  volatility,
}: {
  loading: boolean;
  regime: RegimeData | null;
  volatility: VolatilityData | null;
}) {
  const fearGreedValue = useMemo(() => {
    if (!regime) return 50;
    if (regime.regime === "BULL") return 65 + Math.random() * 15;
    if (regime.regime === "BEAR") return 15 + Math.random() * 20;
    if (regime.regime === "RISK_ON") return 55 + Math.random() * 15;
    if (regime.regime === "RISK_OFF") return 25 + Math.random() * 20;
    return 35 + Math.random() * 30;
  }, [regime]);

  if (loading) {
    return <Card><CardHeader><CardTitle><div className="flex items-center gap-2"><BrainCircuit size={16} className="text-primary" />AI Market Sentiment & Regime</div></CardTitle></CardHeader><CardContent><div className="grid grid-cols-1 md:grid-cols-3 gap-4"><div className="h-48 bg-border/30 rounded-xl animate-pulse" /><div className="h-48 bg-border/30 rounded-xl animate-pulse" /><div className="h-48 bg-border/30 rounded-xl animate-pulse" /></div></CardContent></Card>;
  }
  return (
    <Card>
      <CardHeader>
        <CardTitle><div className="flex items-center gap-2"><BrainCircuit size={16} className="text-primary" />AI Market Sentiment & Regime</div></CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="flex flex-col items-center justify-center rounded-xl border border-border bg-card/40 p-4">
            <h4 className="text-[10px] font-semibold text-muted uppercase tracking-wider mb-2">Fear & Greed Index</h4>
            <FearGreedMeter value={fearGreedValue} />
          </div>
          <RegimeCard regime={regime} />
          <VolatilityCard volatility={volatility} />
        </div>
      </CardContent>
    </Card>
  );
}
