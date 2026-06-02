"use client";

import { motion } from "framer-motion";
import { BarChart3, TrendingUp, Activity, Layers } from "lucide-react";
import { clsx } from "clsx";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { ProgressRing } from "@/components/ui/ProgressRing";
import type { DerivativesData, MarketBreadth } from "@/services/market-types";

export function DerivativesIntel({ data, loading }: { data: DerivativesData | null; loading: boolean }) {
  if (loading || !data) {
    return <Card><CardHeader><CardTitle><div className="flex items-center gap-2"><Layers size={16} className="text-primary" />Derivatives Intelligence</div></CardTitle></CardHeader><CardContent><div className="h-24 bg-border/30 rounded-xl animate-pulse" /></CardContent></Card>;
  }
  return (
    <Card>
      <CardHeader>
        <CardTitle><div className="flex items-center gap-2"><Layers size={16} className="text-primary" />Derivatives Intelligence</div></CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-3">
          <div className="rounded-xl border border-border bg-card/40 p-3 text-center">
            <div className="text-[9px] text-muted mb-1">Put/Call Ratio</div>
            <div className={clsx("text-lg font-bold font-mono", data.put_call_ratio > 1.2 ? "text-danger" : data.put_call_ratio < 0.7 ? "text-success" : "text-warning")}>{data.put_call_ratio.toFixed(2)}</div>
            <Badge variant={data.put_call_ratio > 1.2 ? "danger" : data.put_call_ratio < 0.7 ? "success" : "warning"} className="mt-1">{data.institutional_positioning}</Badge>
          </div>
          <div className="rounded-xl border border-border bg-card/40 p-3 text-center">
            <div className="text-[9px] text-muted mb-1">Max Pain</div>
            <div className="text-lg font-bold font-mono text-foreground">{data.max_pain.toLocaleString()}</div>
            <div className="text-[8px] text-muted mt-1">Highest OI strike</div>
          </div>
          <div className="rounded-xl border border-border bg-card/40 p-3 text-center">
            <div className="text-[9px] text-muted mb-1">Call Buildup</div>
            <div className="text-sm font-bold font-mono text-success">{(data.call_buildup / 1000).toFixed(0)}K</div>
            <div className="text-[8px] text-muted mt-1">OI increasing</div>
          </div>
          <div className="rounded-xl border border-border bg-card/40 p-3 text-center">
            <div className="text-[9px] text-muted mb-1">Put Buildup</div>
            <div className="text-sm font-bold font-mono text-danger">{(data.put_buildup / 1000).toFixed(0)}K</div>
            <div className="text-[8px] text-muted mt-1">OI increasing</div>
          </div>
        </div>
        <div className="flex items-center justify-center gap-4 rounded-xl border border-border bg-card/40 p-3">
          <div className="flex items-center gap-2">
            <Activity size={12} className="text-primary" />
            <span className="text-[10px] text-muted">OI Shift:</span>
            <span className="text-[10px] font-semibold text-foreground">{data.oi_shift}</span>
          </div>
          <div className="w-px h-4 bg-border" />
          <div className="flex items-center gap-2">
            <TrendingUp size={12} className="text-warning" />
            <span className="text-[10px] text-muted">Vol Expectation:</span>
            <span className={clsx("text-[10px] font-semibold", data.volatility_expectation === "Expanding" ? "text-danger" : data.volatility_expectation === "Contracting" ? "text-success" : "text-warning")}>{data.volatility_expectation}</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export function MarketBreadth({ data, loading }: { data: MarketBreadth | null; loading: boolean }) {
  if (loading || !data) {
    return <Card><CardHeader><CardTitle><div className="flex items-center gap-2"><BarChart3 size={16} className="text-primary" />Market Breadth</div></CardTitle></CardHeader><CardContent><div className="h-16 bg-border/30 rounded-xl animate-pulse" /></CardContent></Card>;
  }
  return (
    <Card>
      <CardHeader>
        <CardTitle><div className="flex items-center gap-2"><BarChart3 size={16} className="text-primary" />Market Breadth</div></CardTitle>
      </CardHeader>
      <CardContent>
        <div className="flex items-center justify-center gap-6">
          <div className="flex flex-col items-center">
            <ProgressRing value={data.advance_percent} size={80} color="var(--success)" />
            <span className="text-[10px] font-semibold text-success mt-1">Advancing</span>
            <span className="text-[18px] font-bold font-mono text-foreground">{data.advances}</span>
          </div>
          <div className="flex flex-col items-center">
            <ProgressRing value={data.decline_percent} size={80} color="var(--danger)" />
            <span className="text-[10px] font-semibold text-danger mt-1">Declining</span>
            <span className="text-[18px] font-bold font-mono text-foreground">{data.declines}</span>
          </div>
          <div className="flex flex-col items-center">
            <div className="w-20 h-20 rounded-full border-4 border-primary/30 flex items-center justify-center">
              <div className="text-center">
                <div className="text-lg font-bold font-mono text-foreground">{data.ratio.toFixed(2)}</div>
                <div className="text-[7px] text-muted uppercase tracking-wider">A/D Ratio</div>
              </div>
            </div>
            <span className="text-[10px] font-semibold text-primary mt-1">Ratio</span>
          </div>
        </div>
        <div className="mt-3 h-2 bg-border rounded-full overflow-hidden flex">
          <motion.div
            initial={{ width: 0 }} animate={{ width: `${data.advance_percent}%` }}
            transition={{ duration: 1 }}
            className="h-full bg-success rounded-l-full"
          />
          <motion.div
            initial={{ width: 0 }} animate={{ width: `${data.decline_percent}%` }}
            transition={{ duration: 1 }}
            className="h-full bg-danger rounded-r-full"
          />
        </div>
        <div className="flex items-center justify-between mt-1">
          <span className="text-[9px] text-muted">Total stocks: {data.total}</span>
          <span className={clsx("text-[9px] font-semibold", data.ratio > 1 ? "text-success" : "text-danger")}>{data.ratio > 1 ? "Bullish breadth" : "Bearish breadth"}</span>
        </div>
      </CardContent>
    </Card>
  );
}
