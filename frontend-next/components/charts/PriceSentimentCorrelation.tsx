"use client";

import { useMemo } from "react";
import {
  ComposedChart,
  Line,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
} from "recharts";
import { motion } from "framer-motion";
import { TrendingUp, TrendingDown } from "lucide-react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/Card";
import { generateTimeline, symbolRange, symbolRandom } from "@/lib/symbol-hash";

interface PriceSentimentCorrelationProps {
  symbol?: string;
  sentimentOverall?: number;
  loading?: boolean;
}

export function PriceSentimentCorrelation({
  symbol = "RELIANCE",
  sentimentOverall = 50,
  loading = false,
}: PriceSentimentCorrelationProps) {
  const chartData = useMemo(() => {
    const base = generateTimeline(symbol, 400, 14, 30, 85, 0.18);
    const last = base[base.length - 1];
    const adj = sentimentOverall - last.value;
    const basePrice = symbolRange(symbol, 500, 2000, 3500);
    return base.map((p, i) => {
      const sentiment = Math.round((p.value + adj * ((i + 1) / base.length)) * 10) / 10;
      const price = basePrice + (sentiment - 50) * 12 + (symbolRandom(symbol, 600 + i) - 0.5) * 80;
      return {
        day: p.label,
        sentiment,
        price: Math.round(price * 100) / 100,
        correlation: sentiment >= 50 ? 1 : -1,
      };
    });
  }, [symbol, sentimentOverall]);

  const lastBar = chartData[chartData.length - 1];
  const corrUp = lastBar ? lastBar.sentiment >= 50 : true;

  if (loading) {
    return (
      <div className="rounded-2xl border border-border bg-card/40 p-6">
        <div className="h-5 w-44 bg-border rounded animate-pulse mb-6" />
        <div className="h-[180px] bg-border/30 rounded-xl animate-pulse" />
      </div>
    );
  }

  return (
    <motion.div
      key={`corr-${symbol}`}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
    >
      <Card>
        <CardHeader>
          <CardTitle>Price vs Sentiment</CardTitle>
          <div className="flex items-center gap-2 text-[10px] font-mono">
            <span className={corrUp ? "text-success" : "text-danger"}>
              {corrUp ? "Positive Correlation" : "Negative Correlation"}
            </span>
          </div>
        </CardHeader>
        <CardContent>
          <div className="h-[180px]">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={chartData} margin={{ top: 5, right: 5, left: -20, bottom: 5 }}>
                <defs>
                  <linearGradient id={`corrGrad-${symbol}`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--primary)" stopOpacity={0.15} />
                    <stop offset="100%" stopColor="var(--primary)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                <XAxis dataKey="day" stroke="var(--secondary)" tick={{ fill: "var(--muted)", fontSize: 9 }} tickLine={false} axisLine={false} />
                <YAxis yAxisId="price" stroke="var(--secondary)" tick={{ fill: "var(--muted)", fontSize: 9 }} tickLine={false} axisLine={false} width={45} domain={["auto", "auto"]} tickFormatter={(v: number) => `₹${(v / 1000).toFixed(1)}K`} />
                <YAxis yAxisId="sentiment" orientation="right" stroke="var(--secondary)" tick={{ fill: "var(--muted)", fontSize: 9 }} tickLine={false} axisLine={false} width={25} domain={[0, 100]} />
                <Tooltip
                  content={({ active, payload, label }) => {
                    if (!active || !payload?.length) return null;
                    return (
                      <div className="bg-card/95 backdrop-blur-xl border border-border rounded-xl px-3 py-2 shadow-2xl">
                        <p className="text-[10px] text-muted mb-1">{label}</p>
                        {payload.map((p: any, i2) => (
                          <p key={`${p.name}-${i2}`} style={{ color: p.color }} className="text-[11px] font-mono font-semibold">
                            {p.name}: {p.name === "Price" ? `₹${Number(p.value).toFixed(0)}` : `${p.value.toFixed(1)}`}
                          </p>
                        ))}
                      </div>
                    );
                  }}
                />
                <ReferenceLine y={50} yAxisId="sentiment" stroke="var(--warning)" strokeDasharray="3 3" strokeOpacity={0.3} />
                <Bar yAxisId="sentiment" dataKey="sentiment" fill="var(--primary)" opacity={0.25} radius={[2, 2, 0, 0]} barSize={8} />
                <Line yAxisId="price" type="monotone" dataKey="price" stroke="var(--success)" strokeWidth={2} dot={false} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
