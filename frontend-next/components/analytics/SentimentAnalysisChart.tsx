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
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/Card";

interface SentimentBar {
  label: string;
  score: number;
}

interface SentimentAnalysisChartProps {
  symbol?: string;
  sentiment?: {
    news: number;
    social: number;
    analyst: number;
    technical: number;
    overall: number;
  };
  loading?: boolean;
  className?: string;
}

const DEFAULT_SENTIMENT = {
  news: 50,
  social: 50,
  analyst: 50,
  technical: 50,
  overall: 50,
};

function ChartTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  const value = payload[0].value;
  const isPositive = value >= 50;

  return (
    <div className="bg-card/95 backdrop-blur-xl border border-border rounded-xl px-4 py-3 shadow-2xl">
      <p className="text-xs font-medium text-muted mb-1">{label}</p>
      <p
        className={`text-sm font-bold font-mono ${
          isPositive ? "text-success" : "text-danger"
        }`}
      >
        {value}
        <span className="text-xs ml-0.5">/100</span>
      </p>
    </div>
  );
}

export function SentimentAnalysisChart({
  symbol = "RELIANCE",
  sentiment,
  loading = false,
  className,
}: SentimentAnalysisChartProps) {
  const chartData: SentimentBar[] = useMemo(() => {
    const s = sentiment || DEFAULT_SENTIMENT;
    return [
      { label: "News", score: s.news },
      { label: "Social", score: s.social },
      { label: "Analyst", score: s.analyst },
      { label: "Technical", score: s.technical },
      { label: "Overall", score: s.overall },
    ];
  }, [sentiment]);

  if (loading) {
    return (
      <div className="rounded-2xl border border-border bg-card/40 p-6">
        <div className="h-5 w-44 bg-border rounded animate-pulse mb-6" />
        <div className="h-[250px] bg-border/30 rounded-xl animate-pulse" />
      </div>
    );
  }

  return (
    <motion.div
      key={symbol}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
    >
      <Card className={className}>
        <CardHeader>
          <CardTitle>
            Sentiment Analysis{" "}
            <span className="text-xs font-normal text-muted ml-1">
              {symbol}
            </span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-[250px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={chartData}
                margin={{ top: 10, right: 10, left: 10, bottom: 5 }}
                barSize={36}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="var(--border)"
                  vertical={false}
                />
                <XAxis
                  dataKey="label"
                  stroke="var(--secondary)"
                  tick={{ fill: "var(--muted)", fontSize: 11 }}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  stroke="var(--secondary)"
                  tick={{ fill: "var(--muted)", fontSize: 11 }}
                  tickLine={false}
                  axisLine={false}
                  domain={[0, 100]}
                  tickFormatter={(val) => `${val}`}
                  width={30}
                />
                <Tooltip content={<ChartTooltip />} />
                <ReferenceLine
                  y={50}
                  stroke="var(--secondary)"
                  strokeDasharray="3 3"
                  strokeOpacity={0.5}
                />
                <Bar
                  dataKey="score"
                  radius={[6, 6, 0, 0]}
                  animationDuration={700}
                  animationEasing="ease-out"
                >
                  {chartData.map((entry, index) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={
                        entry.score >= 65
                          ? "var(--success)"
                          : entry.score >= 45
                          ? "var(--warning)"
                          : "var(--danger)"
                      }
                      opacity={0.85}
                    />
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
