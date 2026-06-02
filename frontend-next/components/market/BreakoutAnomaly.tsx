"use client";

import { motion } from "framer-motion";
import { TrendingUp, AlertTriangle, Search } from "lucide-react";
import { clsx } from "clsx";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import type { BreakoutData, AnomalyData } from "@/services/market-types";

const categoryColors: Record<string, string> = {
  breakout: "text-success bg-success/10 border-success/20",
  reversal: "text-primary bg-primary/10 border-primary/20",
  accumulation: "text-purple bg-purple/10 border-purple/20",
  oversold: "text-warning bg-warning/10 border-warning/20",
  overbought: "text-danger bg-danger/10 border-danger/20",
};

export function BreakoutScanner({ data, loading }: { data: BreakoutData | null; loading: boolean }) {
  if (loading || !data) {
    return <Card><CardHeader><CardTitle><div className="flex items-center gap-2"><Search size={16} className="text-primary" />Breakout Scanner</div></CardTitle></CardHeader><CardContent><div className="h-32 bg-border/30 rounded-xl animate-pulse" /></CardContent></Card>;
  }
  return (
    <Card>
      <CardHeader>
        <CardTitle><div className="flex items-center gap-2"><Search size={16} className="text-primary" />Breakout Scanner</div></CardTitle>
        <Badge variant="info">{data.breakouts.length} signals</Badge>
      </CardHeader>
      <CardContent>
        <div className="flex flex-wrap gap-1.5 mb-3">
          {Object.entries(data.counts).map(([cat, count]) => (
            <span key={cat} className={clsx("text-[9px] font-semibold px-2 py-0.5 rounded-full border", categoryColors[cat] || "text-muted bg-white/[0.03] border-border")}>
              {cat} ({count})
            </span>
          ))}
        </div>
        <div className="overflow-x-auto no-scrollbar">
          <table className="w-full text-[11px]">
            <thead>
              <tr className="border-b border-border">
                <th className="text-left text-[9px] text-muted font-semibold uppercase tracking-wider pb-2 pr-2">Symbol</th>
                <th className="text-left text-[9px] text-muted font-semibold uppercase tracking-wider pb-2 pr-2">Category</th>
                <th className="text-right text-[9px] text-muted font-semibold uppercase tracking-wider pb-2 pr-2">Change</th>
                <th className="text-right text-[9px] text-muted font-semibold uppercase tracking-wider pb-2 pr-2">Confidence</th>
                <th className="text-right text-[9px] text-muted font-semibold uppercase tracking-wider pb-2 pr-2">Strength</th>
                <th className="text-right text-[9px] text-muted font-semibold uppercase tracking-wider pb-2">Risk</th>
              </tr>
            </thead>
            <tbody>
              {data.breakouts.slice(0, 10).map((b, i) => (
                <motion.tr
                  key={`${b.symbol}-${i}`} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.03 }}
                  className="border-b border-border/50 hover:bg-white/[0.02] cursor-default"
                >
                  <td className="py-2 pr-2">
                    <div className="font-bold text-foreground">{b.symbol}</div>
                    <div className="text-[8px] text-muted">{b.sector}</div>
                  </td>
                  <td className="py-2 pr-2">
                    <span className={clsx("text-[9px] font-semibold px-1.5 py-0.5 rounded border", categoryColors[b.category] || "text-muted")}>{b.category}</span>
                  </td>
                  <td className={clsx("py-2 pr-2 text-right font-bold font-mono", b.change_percent >= 0 ? "text-success" : "text-danger")}>
                    {b.change_percent >= 0 ? "+" : ""}{b.change_percent.toFixed(1)}%
                  </td>
                  <td className="py-2 pr-2 text-right font-mono">
                    <div className="flex items-center justify-end gap-1">
                      <div className="w-12 h-1.5 bg-border rounded-full overflow-hidden">
                        <div className={clsx("h-full rounded-full", b.confidence > 70 ? "bg-success" : b.confidence > 45 ? "bg-warning" : "bg-danger")} style={{ width: `${b.confidence}%` }} />
                      </div>
                      <span className="text-[10px] font-semibold">{b.confidence.toFixed(0)}%</span>
                    </div>
                  </td>
                  <td className="py-2 pr-2 text-right font-mono text-foreground">{b.breakout_strength.toFixed(1)}</td>
                  <td className="py-2 text-right">
                    <Badge variant={b.risk_level === "Low" ? "success" : b.risk_level === "Medium" ? "warning" : "danger"}>{b.risk_level}</Badge>
                  </td>
                </motion.tr>
              ))}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}

export function AnomalyDetector({ data, loading }: { data: AnomalyData | null; loading: boolean }) {
  if (loading || !data) {
    return <Card><CardHeader><CardTitle><div className="flex items-center gap-2"><AlertTriangle size={16} className="text-warning" />Market Anomaly Scanner</div></CardTitle></CardHeader><CardContent><div className="h-20 bg-border/30 rounded-xl animate-pulse" /></CardContent></Card>;
  }
  return (
    <Card>
      <CardHeader>
        <CardTitle><div className="flex items-center gap-2"><AlertTriangle size={16} className="text-warning" />Market Anomaly Scanner</div></CardTitle>
        <Badge variant={data.total_detected > 0 ? "danger" : "success"}>{data.total_detected} detected</Badge>
      </CardHeader>
      <CardContent>
        <div className="space-y-1.5">
          {data.anomalies.length === 0 && (
            <div className="flex items-center justify-center h-16 text-[11px] text-muted">No anomalies detected</div>
          )}
          {data.anomalies.slice(0, 6).map((a, i) => (
            <motion.div
              key={`${a.symbol}-${i}`}
              initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}
              className={clsx(
                "flex items-center gap-2.5 p-2 rounded-xl border transition-all",
                a.severity === "HIGH" ? "bg-danger/5 border-danger/10" : a.severity === "MEDIUM" ? "bg-warning/5 border-warning/10" : "bg-primary/5 border-primary/10",
              )}
            >
              <div className={clsx("p-1 rounded-lg", a.severity === "HIGH" ? "bg-danger/10" : a.severity === "MEDIUM" ? "bg-warning/10" : "bg-primary/10")}>
                <AlertTriangle size={10} className={a.severity === "HIGH" ? "text-danger" : a.severity === "MEDIUM" ? "text-warning" : "text-primary"} />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-bold text-foreground">{a.symbol}</span>
                  <span className="text-[8px] px-1 py-0.5 rounded bg-white/[0.03] text-muted">{a.sector}</span>
                  <Badge variant={a.severity === "HIGH" ? "danger" : a.severity === "MEDIUM" ? "warning" : "info"}>{a.severity}</Badge>
                </div>
                <div className="flex items-center gap-3 mt-0.5">
                  <span className="text-[9px] text-muted">{a.type}</span>
                  <span className="text-[9px] text-muted font-mono">{a.confidence.toFixed(0)}% confidence</span>
                  <span className={clsx("text-[9px] font-mono", a.change_percent >= 0 ? "text-success" : "text-danger")}>{a.change_percent >= 0 ? "+" : ""}{a.change_percent.toFixed(1)}%</span>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
