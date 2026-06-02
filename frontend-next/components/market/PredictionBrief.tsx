"use client";

import { motion } from "framer-motion";
import { TrendingUp, TrendingDown, BrainCircuit, Sun, Target, BarChart3, Activity } from "lucide-react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import type { PreMarketData, DailyBrief } from "@/services/market-types";

export function PreMarketPrediction({ data, loading }: { data: PreMarketData | null; loading: boolean }) {
  if (loading || !data) {
    return <Card><CardHeader><CardTitle><div className="flex items-center gap-2"><Sun size={16} className="text-warning" />Tomorrow Market Prediction</div></CardTitle></CardHeader><CardContent><div className="h-24 bg-border/30 rounded-xl animate-pulse" /></CardContent></Card>;
  }
  return (
    <Card>
      <CardHeader>
        <CardTitle><div className="flex items-center gap-2"><Sun size={16} className="text-warning" />Tomorrow Market Prediction</div></CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-3">
            <div className="flex items-center gap-4">
              <div className="flex-1 rounded-xl border border-success/20 bg-success/5 p-3 text-center">
                <div className="flex items-center justify-center gap-1 mb-1">
                  <TrendingUp size={14} className="text-success" />
                  <span className="text-[9px] text-success font-semibold uppercase">Gap Up</span>
                </div>
                <div className="text-2xl font-bold font-mono text-success">{data.gap_up_probability.toFixed(0)}%</div>
                <div className="h-1.5 mt-1 bg-border rounded-full overflow-hidden">
                  <motion.div initial={{ width: 0 }} animate={{ width: `${data.gap_up_probability}%` }} transition={{ duration: 1 }} className="h-full bg-success rounded-full" />
                </div>
              </div>
              <div className="flex-1 rounded-xl border border-danger/20 bg-danger/5 p-3 text-center">
                <div className="flex items-center justify-center gap-1 mb-1">
                  <TrendingDown size={14} className="text-danger" />
                  <span className="text-[9px] text-danger font-semibold uppercase">Gap Down</span>
                </div>
                <div className="text-2xl font-bold font-mono text-danger">{data.gap_down_probability.toFixed(0)}%</div>
                <div className="h-1.5 mt-1 bg-border rounded-full overflow-hidden">
                  <motion.div initial={{ width: 0 }} animate={{ width: `${data.gap_down_probability}%` }} transition={{ duration: 1 }} className="h-full bg-danger rounded-full" />
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-primary/5 border border-primary/10">
              <BrainCircuit size={12} className="text-primary" />
              <span className="text-[11px] text-primary/80 font-medium">{data.prediction}</span>
            </div>
            <div className="flex items-center gap-3">
              <Badge variant={data.overnight_global_impact === "Positive" ? "success" : data.overnight_global_impact === "Negative" ? "danger" : "warning"}>
                Overnight: {data.overnight_global_impact}
              </Badge>
              <Badge variant={data.futures_sentiment === "Bullish" ? "success" : data.futures_sentiment === "Bearish" ? "danger" : "warning"}>
                Futures: {data.futures_sentiment}
              </Badge>
            </div>
          </div>
          <div className="rounded-xl border border-border bg-card/40 p-3">
            <h4 className="text-[9px] font-semibold text-muted uppercase tracking-wider mb-2">Key Levels</h4>
            <div className="grid grid-cols-2 gap-2">
              <div className="p-2 rounded-lg border border-success/20 bg-success/5">
                <span className="text-[8px] text-success font-semibold">Resistance 2</span>
                <div className="text-sm font-bold font-mono text-foreground">{data.key_levels.resistance_2.toLocaleString()}</div>
              </div>
              <div className="p-2 rounded-lg border border-success/20 bg-success/5">
                <span className="text-[8px] text-success font-semibold">Resistance 1</span>
                <div className="text-sm font-bold font-mono text-foreground">{data.key_levels.resistance_1.toLocaleString()}</div>
              </div>
              <div className="p-2 rounded-lg border border-danger/20 bg-danger/5">
                <span className="text-[8px] text-danger font-semibold">Support 1</span>
                <div className="text-sm font-bold font-mono text-foreground">{data.key_levels.support_1.toLocaleString()}</div>
              </div>
              <div className="p-2 rounded-lg border border-danger/20 bg-danger/5">
                <span className="text-[8px] text-danger font-semibold">Support 2</span>
                <div className="text-sm font-bold font-mono text-foreground">{data.key_levels.support_2.toLocaleString()}</div>
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export function AIDailyBrief({ data, loading }: { data: DailyBrief | null; loading: boolean }) {
  if (loading || !data) {
    return <Card><CardHeader><CardTitle><div className="flex items-center gap-2"><BrainCircuit size={16} className="text-primary" />AI Daily Market Brief</div></CardTitle></CardHeader><CardContent><div className="h-32 bg-border/30 rounded-xl animate-pulse" /></CardContent></Card>;
  }
  return (
    <Card className="border-primary/20">
      <CardHeader>
        <CardTitle><div className="flex items-center gap-2">
          <BrainCircuit size={16} className="text-primary" />
          AI Daily Market Brief
        </div></CardTitle>
        <Badge variant="primary">Hedge Fund Style</Badge>
      </CardHeader>
      <CardContent>
        <div className="relative overflow-hidden rounded-xl border border-primary/20 bg-gradient-to-br from-primary/[0.03] to-transparent p-4 mb-4">
          <div className="flex items-center gap-2 mb-2">
            <Activity size={12} className="text-primary" />
            <span className="text-[9px] font-semibold text-primary uppercase tracking-wider">Market Briefing</span>
          </div>
          <div className="flex items-center gap-2 mb-3">
            <Badge variant={data.market_mood === "Bullish" ? "success" : data.market_mood === "Bearish" ? "danger" : "warning"}>{data.market_mood}</Badge>
            <span className="text-[10px] text-muted">{data.market_mood_detail}</span>
          </div>
          <p className="text-[12px] text-foreground/90 leading-relaxed">{data.brief_summary}</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          <div className="rounded-xl border border-success/20 bg-success/5 p-3">
            <div className="flex items-center gap-1.5 mb-2">
              <TrendingUp size={10} className="text-success" />
              <span className="text-[9px] font-semibold text-success uppercase tracking-wider">Strongest Sectors</span>
            </div>
            {data.strongest_sectors.map(s => <div key={s} className="text-[11px] font-semibold text-foreground py-0.5">{s}</div>)}
            <div className="mt-2 pt-2 border-t border-success/10">
              <span className="text-[9px] text-muted">Opportunities</span>
              {data.opportunities.map((o, i) => <div key={i} className="text-[10px] text-foreground/70 py-0.5">{o}</div>)}
            </div>
          </div>
          <div className="rounded-xl border border-danger/20 bg-danger/5 p-3">
            <div className="flex items-center gap-1.5 mb-2">
              <TrendingDown size={10} className="text-danger" />
              <span className="text-[9px] font-semibold text-danger uppercase tracking-wider">Weakest Sectors</span>
            </div>
            {data.weakest_sectors.map(s => <div key={s} className="text-[11px] font-semibold text-foreground py-0.5">{s}</div>)}
            <div className="mt-2 pt-2 border-t border-danger/10">
              <span className="text-[9px] text-muted">Biggest Risks</span>
              {data.biggest_risks.map((r, i) => <div key={i} className="text-[10px] text-danger/70 py-0.5">{r}</div>)}
            </div>
          </div>
          <div className="rounded-xl border border-primary/20 bg-primary/5 p-3">
            <div className="flex items-center gap-1.5 mb-2">
              <Target size={10} className="text-primary" />
              <span className="text-[9px] font-semibold text-primary uppercase tracking-wider">Key Events</span>
            </div>
            <div className="space-y-1.5">
              {data.key_macro_events.map((ev, i) => (
                <div key={i} className="flex items-center gap-1.5">
                  <div className="w-1 h-1 rounded-full bg-primary" />
                  <span className="text-[10px] text-foreground/80">{ev}</span>
                </div>
              ))}
            </div>
            <div className="mt-2 pt-2 border-t border-primary/10">
              <div className="flex items-center gap-1">
                <BarChart3 size={9} className="text-primary" />
                <span className="text-[9px] text-muted">Institutional Activity</span>
              </div>
              <p className="text-[10px] text-foreground/70 mt-0.5">{data.institutional_activity}</p>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
