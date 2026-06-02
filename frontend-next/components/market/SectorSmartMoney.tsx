"use client";

import { motion } from "framer-motion";
import { TrendingUp, TrendingDown, Building2, DollarSign, BrainCircuit, BarChart3 } from "lucide-react";
import { clsx } from "clsx";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import type { SectorRotation, InstitutionalFlow } from "@/services/market-types";

export function SectorRotationPanel({ data, loading }: { data: SectorRotation | null; loading: boolean }) {
  if (loading || !data) {
    return <Card><CardHeader><CardTitle><div className="flex items-center gap-2"><Building2 size={16} className="text-primary" />Sector Rotation Intelligence</div></CardTitle></CardHeader><CardContent><div className="grid grid-cols-2 md:grid-cols-5 gap-2"><div className="h-16 bg-border/30 rounded-xl animate-pulse" /><div className="h-16 bg-border/30 rounded-xl animate-pulse" /><div className="h-16 bg-border/30 rounded-xl animate-pulse" /><div className="h-16 bg-border/30 rounded-xl animate-pulse" /><div className="h-16 bg-border/30 rounded-xl animate-pulse" /></div></CardContent></Card>;
  }
  const maxStrength = Math.max(...data.sectors.map(s => s.strength), 1);
  return (
    <Card>
      <CardHeader>
        <CardTitle><div className="flex items-center gap-2"><Building2 size={16} className="text-primary" />Sector Rotation Intelligence</div></CardTitle>
        <div className="flex items-center gap-2">
          <Badge variant="success">{data.strongest[0] || "N/A"} Leading</Badge>
          <Badge variant="danger">{data.weakest[0] || "N/A"} Lagging</Badge>
        </div>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 md:grid-cols-5 gap-2 mb-4">
          {data.sectors.map((s, i) => {
            const isUp = s.change >= 0;
            const intensity = Math.min(Math.abs(s.change) / 4, 1);
            return (
              <motion.div
                key={`${s.sector}-${i}`}
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: i * 0.03 }}
                className={clsx("relative rounded-xl border p-2.5 transition-all hover:scale-[1.02] cursor-default", isUp ? "border-success/20" : "border-danger/20")}
                style={{ backgroundColor: isUp ? `rgba(0,255,156,${0.04 + intensity * 0.15})` : `rgba(255,77,77,${0.04 + intensity * 0.15})` }}
              >
                <div className="text-[10px] font-bold text-foreground mb-1">{s.sector}</div>
                <div className="flex items-center gap-1">
                  {isUp ? <TrendingUp size={10} className="text-success" /> : <TrendingDown size={10} className="text-danger" />}
                  <span className={clsx("text-[11px] font-bold font-mono", isUp ? "text-success" : "text-danger")}>{isUp ? "+" : ""}{s.change.toFixed(1)}%</span>
                </div>
                <div className="mt-1.5 h-1 bg-border/50 rounded-full overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${(s.strength / maxStrength) * 100}%` }}
                    transition={{ duration: 1, delay: i * 0.05 }}
                    className={clsx("h-full rounded-full", isUp ? "bg-success" : "bg-danger")}
                  />
                </div>
                <div className="flex items-center justify-between mt-1">
                  <span className="text-[8px] text-muted">{s.momentum > 0 ? "+" : ""}{s.momentum.toFixed(1)}</span>
                  <span className="text-[8px] text-muted font-mono">{s.strength.toFixed(0)}%</span>
                </div>
              </motion.div>
            );
          })}
        </div>
        <div className="flex items-center gap-2 rounded-xl bg-primary/5 border border-primary/10 p-3">
          <BrainCircuit size={14} className="text-primary shrink-0" />
          <p className="text-[11px] text-primary/80 leading-relaxed">{data.ai_insight}</p>
        </div>
      </CardContent>
    </Card>
  );
}

function AnimatedBar({ value, maxAbs, label, color, direction }: { value: number; maxAbs: number; label: string; color: string; direction: "inflow" | "outflow" }) {
  const pct = Math.abs(value) / maxAbs * 100;
  return (
    <div className="space-y-0.5">
      <div className="flex items-center justify-between">
        <span className="text-[10px] font-semibold text-muted">{label}</span>
        <span className={clsx("text-[10px] font-bold font-mono", direction === "inflow" ? "text-success" : "text-danger")}>
          {direction === "inflow" ? "+" : ""}₹{Math.abs(value).toLocaleString()}Cr
        </span>
      </div>
      <div className="h-2 bg-border rounded-full overflow-hidden">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${Math.min(pct, 100)}%` }}
          transition={{ duration: 1, ease: "easeOut" }}
          className={clsx("h-full rounded-full", direction === "inflow" ? "bg-success" : "bg-danger")}
          style={{ opacity: 0.8 }}
        />
      </div>
    </div>
  );
}

export function SmartMoneyTracker({ data, loading }: { data: InstitutionalFlow | null; loading: boolean }) {
  if (loading || !data) {
    return <Card><CardHeader><CardTitle><div className="flex items-center gap-2"><DollarSign size={16} className="text-warning" />Smart Money Activity</div></CardTitle></CardHeader><CardContent><div className="h-24 bg-border/30 rounded-xl animate-pulse" /></CardContent></Card>;
  }
  const maxAbs = Math.max(Math.abs(data.fii_net), Math.abs(data.dii_net), 1);
  return (
    <Card>
      <CardHeader>
        <CardTitle><div className="flex items-center gap-2"><DollarSign size={16} className="text-warning" />Smart Money Activity</div></CardTitle>
        <Badge variant={data.institutional_sentiment === "Accumulating" ? "success" : "danger"}>{data.institutional_sentiment}</Badge>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <h4 className="text-[10px] font-semibold text-muted uppercase tracking-wider mb-2">Institutional Flow (₹ Cr)</h4>
            <AnimatedBar value={data.fii_net} maxAbs={maxAbs} label="FII Net" color="var(--success)" direction={data.fii_net >= 0 ? "inflow" : "outflow"} />
            <AnimatedBar value={data.dii_net} maxAbs={maxAbs} label="DII Net" color="var(--primary)" direction={data.dii_net >= 0 ? "inflow" : "outflow"} />
            <AnimatedBar value={data.net_institutional} maxAbs={maxAbs} label="Total Institutional" color={data.net_institutional >= 0 ? "var(--success)" : "var(--danger)"} direction={data.net_institutional >= 0 ? "inflow" : "outflow"} />
          </div>
          <div className="space-y-3">
            <div>
              <h4 className="text-[10px] font-semibold text-muted uppercase tracking-wider mb-1.5">Preferred Sectors</h4>
              <div className="flex flex-wrap gap-1.5">
                {data.preferred_sectors.map(s => <Badge key={s} variant="success">{s}</Badge>)}
              </div>
            </div>
            <div>
              <h4 className="text-[10px] font-semibold text-muted uppercase tracking-wider mb-1.5">Exiting Sectors</h4>
              <div className="flex flex-wrap gap-1.5">
                {data.exiting_sectors.map(s => <Badge key={s} variant="danger">{s}</Badge>)}
              </div>
            </div>
            <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-card/40 border border-border">
              <BarChart3 size={12} className="text-primary" />
              <span className="text-[10px] text-muted">Accumulation Strength:</span>
              <span className="text-[11px] font-bold text-primary font-mono">{data.accumulation_strength.toFixed(0)}%</span>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
