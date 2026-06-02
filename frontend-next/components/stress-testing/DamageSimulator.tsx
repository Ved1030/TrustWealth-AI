"use client";

import { useMemo } from "react";
import { motion } from "framer-motion";
import { TrendingDown } from "lucide-react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell, LabelList } from "recharts";
import type { SimulationResult } from "@/types/stress-test";
import { getSectorColor } from "@/services/stress-test";

interface Props {
  data: SimulationResult | null;
  loading?: boolean;
}

function formatValue(v: number): string {
  if (v >= 10000000) return `₹${(v / 10000000).toFixed(2)}Cr`;
  if (v >= 100000) return `₹${(v / 100000).toFixed(2)}L`;
  if (v >= 1000) return `₹${(v / 1000).toFixed(1)}K`;
  return `₹${v.toFixed(0)}`;
}

export function DamageSimulator({ data, loading }: Props) {
  const waterfallChart = useMemo(() => {
    if (!data) return [];
    return data.waterfallData.map(d => ({
      name: d.name,
      loss: Math.round(d.value),
    }));
  }, [data]);

  const sectorChart = useMemo(() => {
    if (!data?.sectorDamage) return [];
    return Object.entries(data.sectorDamage).map(([sector, sd]) => ({
      sector,
      before: Math.round(sd.before),
      after: Math.round(sd.after),
      damage: Math.round(sd.damage),
      damagePercent: sd.before > 0 ? Math.round((sd.damage / sd.before) * 100) : 0,
    })).sort((a, b) => b.damage - a.damage);
  }, [data]);

  if (loading || !data) {
    return (
      <Card>
        <CardHeader><CardTitle>Portfolio Damage Simulator</CardTitle></CardHeader>
        <CardContent>
          <div className="space-y-4 animate-pulse">
            <div className="h-20 bg-border/30 rounded-xl" />
            <div className="h-40 bg-border/30 rounded-xl" />
            <div className="h-32 bg-border/30 rounded-xl" />
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <TrendingDown className="w-4 h-4 text-danger" />
          Portfolio Damage Simulator
        </CardTitle>
        <Badge variant="danger">IMPACT ANALYSIS</Badge>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="grid grid-cols-2 gap-4">
          <div className="p-4 rounded-xl bg-success/5 border border-success/20">
            <p className="text-[10px] font-mono uppercase text-muted-foreground mb-1">Before Crisis</p>
            <p className="text-xl font-bold text-success font-mono">{formatValue(data.portfolioBefore)}</p>
          </div>
          <div className="p-4 rounded-xl bg-danger/5 border border-danger/20">
            <p className="text-[10px] font-mono uppercase text-muted-foreground mb-1">After Crisis</p>
            <p className="text-xl font-bold text-danger font-mono">{formatValue(data.portfolioAfter)}</p>
          </div>
        </div>

        <div>
          <p className="text-xs font-semibold text-muted-foreground mb-3 font-mono uppercase tracking-wider">Sector-wise Damage</p>
          <div className="space-y-2">
            {sectorChart.map((s, i) => (
              <div key={`${s.sector}-${i}`}>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-foreground font-medium">{s.sector}</span>
                  <span className="text-danger font-mono font-bold">-{s.damagePercent}%</span>
                </div>
                <div className="h-2.5 bg-background rounded-full overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${Math.min(s.damagePercent, 100)}%` }}
                    transition={{ duration: 1, ease: "easeOut" }}
                    className="h-full rounded-full"
                    style={{ backgroundColor: getSectorColor(s.sector) }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div>
          <p className="text-xs font-semibold text-muted-foreground mb-3 font-mono uppercase tracking-wider">Loss Waterfall</p>
          <div className="h-48">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={waterfallChart}>
                <CartesianGrid stroke="#1F2937" vertical={false} strokeDasharray="3 3" />
                <XAxis dataKey="name" stroke="#6B7280" fontSize={10} tickLine={false} axisLine={false} />
                <YAxis stroke="#6B7280" fontSize={10} tickLine={false} axisLine={false} tickFormatter={(v) => `₹${(v / 1000).toFixed(0)}K`} />
                <Tooltip
                  contentStyle={{ background: '#0B1120', border: '1px solid #1E293B', borderRadius: '8px' }}
                  labelStyle={{ color: '#F8FAFC' }}
                  formatter={(value: any) => [`₹${(value as number).toLocaleString('en-IN')}`, 'Loss']}
                />
                <Bar dataKey="loss" radius={[4, 4, 0, 0]}>
                  {waterfallChart.map((_, i) => (
                    <Cell key={i} fill="#FF4D4D" fillOpacity={0.7 + (1 - i / waterfallChart.length) * 0.3} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <p className="text-xs font-semibold text-muted-foreground mb-2 font-mono uppercase tracking-wider">Top Losers</p>
            <div className="space-y-1.5">
              {data.topLosers.map((h, i) => (
                <div key={`${h.symbol}-${i}`} className="flex items-center justify-between p-2 rounded-lg bg-danger/5 border border-danger/10">
                  <div>
                    <span className="text-xs font-bold text-foreground">{h.symbol}</span>
                    <span className="text-[10px] text-muted-foreground ml-1">{h.sector}</span>
                  </div>
                  <span className="text-xs font-mono font-bold text-danger">-{h.loss.toFixed(1)}%</span>
                </div>
              ))}
            </div>
          </div>
          <div>
            <p className="text-xs font-semibold text-muted-foreground mb-2 font-mono uppercase tracking-wider">Resilient</p>
            <div className="space-y-1.5">
              {data.resilientHoldings.map((h, i) => (
                <div key={`${h.symbol}-${i}`} className="flex items-center justify-between p-2 rounded-lg bg-success/5 border border-success/10">
                  <div>
                    <span className="text-xs font-bold text-foreground">{h.symbol}</span>
                    <span className="text-[10px] text-muted-foreground ml-1">{h.sector}</span>
                  </div>
                  <span className="text-xs font-mono font-bold text-success">-{h.loss.toFixed(1)}%</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {data.damageCascade.length > 0 && (
          <div>
            <p className="text-xs font-semibold text-muted-foreground mb-2 font-mono uppercase tracking-wider">Damage Cascade</p>
            <div className="flex flex-wrap gap-2">
              {data.damageCascade.slice(0, 5).map((c, i) => (
                <motion.div
                  key={`${c.from}-${c.to}`}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.1 }}
                  className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-danger/10 border border-danger/20 text-xs"
                >
                  <span className="text-danger font-semibold">{c.from}</span>
                  <span className="text-muted-foreground">→</span>
                  <span className="text-warning font-semibold">{c.to}</span>
                  <Badge variant="danger" className="text-[9px] px-1 py-0">{c.severity}%</Badge>
                </motion.div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
