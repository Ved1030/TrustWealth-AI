"use client";

import { useMemo } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
  Cell,
} from "recharts";
import { motion } from "framer-motion";
import { BarChart3 } from "lucide-react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/Card";
import { generateTimeline, symbolRange, symbolRandom } from "@/lib/symbol-hash";

interface VolumeAnalysisChartProps {
  symbol?: string;
  loading?: boolean;
  className?: string;
}

export function VolumeAnalysisChart({
  symbol = "RELIANCE",
  loading = false,
  className,
}: VolumeAnalysisChartProps) {
  const chartData = useMemo(() => {
    const base = generateTimeline(symbol, 700, 20, 0.5, 5, 0.4);
    const avgVol = symbolRange(symbol, 800, 1.2, 2.5);
    return base.map((p, i) => {
      const volume = p.value;
      const isSpike = volume > avgVol * 1.5;
      return {
        label: p.label,
        volume: Math.round(volume * 100) / 100,
        avgVol: Math.round(avgVol * 100) / 100,
        isSpike,
        pressure: symbolRandom(symbol, 900 + i) > 0.5 ? "buy" : "sell",
      };
    });
  }, [symbol]);

  const spikes = chartData.filter((d) => d.isSpike).length;
  const buyPressure = chartData.filter((d) => d.pressure === "buy").length;
  const buyRatio = Math.round((buyPressure / chartData.length) * 100);

  if (loading) {
    return (
      <div className="rounded-2xl border border-border bg-card/40 p-6">
        <div className="h-5 w-36 bg-border rounded animate-pulse mb-6" />
        <div className="h-[180px] bg-border/30 rounded-xl animate-pulse" />
      </div>
    );
  }

  return (
    <motion.div
      key={`vol-${symbol}`}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
    >
      <Card className={className}>
        <CardHeader>
          <CardTitle>
            <div className="flex items-center gap-2">
              <BarChart3 size={14} className="text-primary" />
              Volume Analysis
            </div>
          </CardTitle>
          <div className="flex items-center gap-3 text-[10px] font-mono">
            <span className="text-danger">{spikes} spikes</span>
            <span className="text-success">{buyRatio}% buy</span>
          </div>
        </CardHeader>
        <CardContent>
          <div className="h-[180px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 5, right: 5, left: -20, bottom: 5 }} barSize={6}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                <XAxis dataKey="label" stroke="var(--secondary)" tick={{ fill: "var(--muted)", fontSize: 9 }} tickLine={false} axisLine={false} />
                <YAxis stroke="var(--secondary)" tick={{ fill: "var(--muted)", fontSize: 9 }} tickLine={false} axisLine={false} width={25} />
                <Tooltip
                  content={({ active, payload, label }) => {
                    if (!active || !payload?.length) return null;
                    const d = payload[0].payload;
                    return (
                      <div className="bg-card/95 backdrop-blur-xl border border-border rounded-xl px-3 py-2 shadow-2xl">
                        <p className="text-[10px] text-muted mb-1">{label}</p>
                        <p className="text-[11px] font-mono font-semibold" style={{ color: d.isSpike ? "var(--danger)" : "var(--primary)" }}>
                          Vol: {d.volume.toFixed(1)}M
                        </p>
                        <p className="text-[10px] text-muted">{d.isSpike ? "Unusual Spike" : "Normal"}</p>
                      </div>
                    );
                  }}
                />
                <ReferenceLine y={chartData[0]?.avgVol ?? 1.5} stroke="var(--warning)" strokeDasharray="3 3" strokeOpacity={0.4} />
                <Bar dataKey="volume" radius={[1, 1, 0, 0]} animationDuration={600}>
                  {chartData.map((entry, i) => (
                    <Cell key={i} fill={entry.isSpike ? "var(--danger)" : "var(--primary)"} opacity={entry.isSpike ? 0.9 : 0.4} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
