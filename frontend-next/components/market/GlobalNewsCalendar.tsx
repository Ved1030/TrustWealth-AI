"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Globe, Newspaper, CalendarDays, TrendingUp, TrendingDown, Clock, BrainCircuit } from "lucide-react";
import { clsx } from "clsx";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import type { GlobalMarketData, NewsData, CalendarEvent } from "@/services/market-types";

const regionColors: Record<string, string> = {
  "US Markets": "text-primary border-primary/20 bg-primary/5",
  Europe: "text-purple border-purple/20 bg-purple/5",
  Asia: "text-warning border-warning/20 bg-warning/5",
  Commodities: "text-emerald border-emerald/20 bg-emerald/5",
  Crypto: "text-pink border-pink/20 bg-pink/5",
  Forex: "text-cyan border-cyan/20 bg-cyan/5",
};

function MarketGroup({ name, items }: { name: string; items: any[] }) {
  return (
    <div className={clsx("rounded-xl border p-3", regionColors[name] || "border-border bg-card/40")}>
      <h4 className="text-[9px] font-bold uppercase tracking-wider mb-2 text-muted">{name}</h4>
      <div className="space-y-1.5">
        {items.map((item: any, i) => (
          <div key={`${item.name}-${i}`} className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <span className="text-[10px] font-semibold text-foreground">{item.name}</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-mono text-foreground">{item.price.toLocaleString()}</span>
              <span className={clsx("flex items-center gap-0.5 text-[9px] font-mono font-semibold", item.change_percent >= 0 ? "text-success" : "text-danger")}>
                {item.change_percent >= 0 ? <TrendingUp size={8} /> : <TrendingDown size={8} />}
                {item.change_percent >= 0 ? "+" : ""}{item.change_percent.toFixed(2)}%
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function GlobalMarketIntel({ data, loading }: { data: GlobalMarketData | null; loading: boolean }) {
  if (loading || !data) {
    return <Card><CardHeader><CardTitle><div className="flex items-center gap-2"><Globe size={16} className="text-primary" />Global Market Intelligence</div></CardTitle></CardHeader><CardContent><div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-2"><div className="h-32 bg-border/30 rounded-xl animate-pulse" /><div className="h-32 bg-border/30 rounded-xl animate-pulse" /><div className="h-32 bg-border/30 rounded-xl animate-pulse" /></div></CardContent></Card>;
  }
  return (
    <Card>
      <CardHeader>
        <CardTitle><div className="flex items-center gap-2"><Globe size={16} className="text-primary" />Global Market Intelligence</div></CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-2 mb-3">
          {Object.entries(data.markets).map(([region, items]) => (
            <MarketGroup key={region} name={region} items={items} />
          ))}
        </div>
        <div className="flex items-center gap-2 rounded-xl bg-primary/5 border border-primary/10 p-3">
          <BrainCircuit size={14} className="text-primary shrink-0" />
          <p className="text-[11px] text-primary/80">{data.correlation_insight}</p>
        </div>
      </CardContent>
    </Card>
  );
}

export function AIMarketNews({ data, loading }: { data: NewsData | null; loading: boolean }) {
  const [activeCategory, setActiveCategory] = useState<string>("All");
  if (loading || !data) {
    return <Card><CardHeader><CardTitle><div className="flex items-center gap-2"><Newspaper size={16} className="text-primary" />AI Market News</div></CardTitle></CardHeader><CardContent><div className="space-y-2"><div className="h-16 bg-border/30 rounded-xl animate-pulse" /><div className="h-16 bg-border/30 rounded-xl animate-pulse" /></div></CardContent></Card>;
  }
  const filtered = activeCategory === "All" ? data.news : data.news.filter(n => n.impact === activeCategory);
  const sentimentIcon = (s: string) => s === "Bullish" ? "text-success" : s === "Bearish" ? "text-danger" : "text-warning";
  return (
    <Card>
      <CardHeader>
        <CardTitle><div className="flex items-center gap-2"><Newspaper size={16} className="text-primary" />AI Market News</div></CardTitle>
      </CardHeader>
      <CardContent>
        <div className="flex flex-wrap gap-1.5 mb-3">
          {["All", ...data.categories].map(cat => (
            <button key={cat} onClick={() => setActiveCategory(cat)}
              className={clsx("text-[9px] font-semibold px-2 py-1 rounded-lg border transition-all", activeCategory === cat ? "bg-primary/10 border-primary/20 text-primary" : "bg-transparent border-border text-muted hover:text-foreground")}
            >{cat}</button>
          ))}
        </div>
        <div className="space-y-2">
          {filtered.map((item, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}
              className="p-3 rounded-xl border border-border bg-card/40 hover:bg-card/60 transition-all"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-[9px] px-1.5 py-0.5 rounded bg-white/[0.03] text-muted">{item.category}</span>
                    <Badge variant={item.impact === "High Impact" ? "danger" : item.impact === "Medium Impact" ? "warning" : "info"}>{item.impact}</Badge>
                    <span className={clsx("text-[9px] font-semibold", sentimentIcon(item.sentiment))}>{item.sentiment}</span>
                  </div>
                  <p className="text-[12px] font-semibold text-foreground leading-snug mb-1">{item.title}</p>
                  <p className="text-[9px] text-muted italic">{item.ai_interpretation}</p>
                  <div className="flex items-center gap-2 mt-1.5">
                    {item.affected_sectors.map(s => <span key={s} className="text-[8px] px-1.5 py-0.5 rounded bg-primary/5 text-primary/80 border border-primary/10">{s}</span>)}
                  </div>
                </div>
                <div className="flex items-center gap-1 text-[9px] text-muted shrink-0">
                  <Clock size={9} />
                  <span>{Math.floor((Date.now() - new Date(item.timestamp).getTime()) / 3600000)}h ago</span>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

export function EconomicCalendar({ data, loading }: { data: CalendarEvent[] | null; loading: boolean }) {
  if (loading || !data) {
    return <Card><CardHeader><CardTitle><div className="flex items-center gap-2"><CalendarDays size={16} className="text-primary" />Macro Economic Calendar</div></CardTitle></CardHeader><CardContent><div className="space-y-1.5"><div className="h-14 bg-border/30 rounded-xl animate-pulse" /><div className="h-14 bg-border/30 rounded-xl animate-pulse" /></div></CardContent></Card>;
  }
  return (
    <Card>
      <CardHeader>
        <CardTitle><div className="flex items-center gap-2"><CalendarDays size={16} className="text-primary" />Macro Economic Calendar</div></CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-1.5">
          {data.map((ev, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}
              className="flex items-start gap-3 p-2.5 rounded-xl border border-border bg-card/40"
            >
              <div className="flex flex-col items-center min-w-[44px]">
                <span className="text-[10px] font-bold text-foreground font-mono">{new Date(ev.date).getDate()}</span>
                <span className="text-[8px] text-muted">{new Date(ev.date).toLocaleString("default", { month: "short" })}</span>
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-bold text-foreground">{ev.event}</span>
                  <Badge variant={ev.impact === "High" ? "danger" : ev.impact === "Medium" ? "warning" : "info"}>{ev.impact}</Badge>
                </div>
                <div className="flex items-center gap-3 mt-0.5">
                  <span className="text-[9px] text-muted">{ev.category}</span>
                  <span className="text-[9px] text-muted">Vol: {ev.volatility_expectation}</span>
                </div>
                <div className="flex flex-wrap gap-1 mt-1">
                  {ev.affected_sectors.map(s => <span key={s} className="text-[8px] px-1.5 py-0.5 rounded bg-white/[0.03] text-muted border border-border/50">{s}</span>)}
                </div>
                <div className="flex items-center gap-1 mt-1">
                  <BrainCircuit size={8} className="text-primary" />
                  <span className="text-[9px] text-primary/70 italic">{ev.ai_prediction}</span>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
