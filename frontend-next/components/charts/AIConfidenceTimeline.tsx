"use client";

import { useMemo } from "react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Area,
  AreaChart,
} from "recharts";
import { motion } from "framer-motion";
import { Brain } from "lucide-react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/Card";
import { generateTimeline } from "@/lib/symbol-hash";

interface AIConfidenceTimelineProps {
  symbol?: string;
  confidence?: number;
  loading?: boolean;
  className?: string;
}

export function AIConfidenceTimeline({
  symbol = "RELIANCE",
  confidence = 78,
  loading = false,
  className,
}: AIConfidenceTimelineProps) {
  const chartData = useMemo(() => {
    const base = generateTimeline(symbol, 300, 14, 55, 95, 0.12);
    const last = base[base.length - 1];
    const adj = confidence - last.value;
    return base.map((p, i) => ({
      day: p.label,
      confidence: Math.round((p.value + adj * ((i + 1) / base.length)) * 10) / 10,
    }));
  }, [symbol, confidence]);

  const avg = Math.round(chartData.reduce((s, p) => s + p.confidence, 0) / chartData.length);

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
      key={`ai-conf-${symbol}`}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
    >
      <Card className={className}>
        <CardHeader>
          <CardTitle>
            <div className="flex items-center gap-2">
              <Brain size={14} className="text-primary" />
              AI Confidence
            </div>
          </CardTitle>
          <div className="text-[10px] font-mono text-muted">
            Avg: <span className="text-foreground font-bold">{avg}%</span>
          </div>
        </CardHeader>
        <CardContent>
          <div className="h-[180px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 5, right: 5, left: -20, bottom: 5 }}>
                <defs>
                  <linearGradient id={`aiConfGrad-${symbol}`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--primary)" stopOpacity={0.2} />
                    <stop offset="100%" stopColor="var(--primary)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                <XAxis dataKey="day" stroke="var(--secondary)" tick={{ fill: "var(--muted)", fontSize: 9 }} tickLine={false} axisLine={false} />
                <YAxis domain={[40, 100]} stroke="var(--secondary)" tick={{ fill: "var(--muted)", fontSize: 9 }} tickLine={false} axisLine={false} width={25} />
                <Tooltip
                  content={({ active, payload, label }) => {
                    if (!active || !payload?.length) return null;
                    return (
                      <div className="bg-card/95 backdrop-blur-xl border border-border rounded-xl px-3 py-2 shadow-2xl">
                        <p className="text-[10px] text-muted">{label}</p>
                        <p className="text-xs font-bold text-primary font-mono">{payload[0].value}%</p>
                      </div>
                    );
                  }}
                />
                <Area type="monotone" dataKey="confidence" stroke="var(--primary)" strokeWidth={2} fill={`url(#aiConfGrad-${symbol})`} dot={false} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
