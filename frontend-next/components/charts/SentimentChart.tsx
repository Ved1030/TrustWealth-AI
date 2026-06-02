"use client";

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
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/Card";

interface SentimentItem {
  label: string;
  score: number;
}

interface SentimentChartProps {
  data?: SentimentItem[];
  loading?: boolean;
}

const defaultData: SentimentItem[] = [
  { label: "News", score: 0.65 },
  { label: "Social", score: 0.32 },
  { label: "Analyst", score: -0.18 },
  { label: "Technical", score: 0.71 },
  { label: "Overall", score: 0.38 },
];

function CustomTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  const value = payload[0].value;
  const isPositive = value >= 0;

  return (
    <div className="bg-card/95 backdrop-blur-xl border border-border rounded-xl px-4 py-3 shadow-2xl">
      <p className="text-xs font-medium text-muted mb-1">{label}</p>
      <p className={`text-sm font-bold font-mono ${isPositive ? "text-success" : "text-danger"}`}>
        {value >= 0 ? "+" : ""}{(value * 100).toFixed(0)}
        <span className="text-xs ml-0.5">%</span>
      </p>
    </div>
  );
}

export function SentimentChart({ data, loading }: SentimentChartProps) {
  const chartData = data || defaultData;

  if (loading) {
    return (
      <div className="rounded-2xl border border-border bg-card/40 p-6">
        <div className="h-5 w-36 bg-border rounded animate-pulse mb-6" />
        <div className="h-[250px] bg-border/30 rounded-xl animate-pulse" />
      </div>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Sentiment Analysis</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="h-[250px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={chartData}
              margin={{ top: 10, right: 10, left: 10, bottom: 5 }}
              barSize={32}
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
                domain={[-1, 1]}
                tickFormatter={(val) => `${(val * 100).toFixed(0)}%`}
                width={40}
              />
              <Tooltip content={<CustomTooltip />} />
              <ReferenceLine y={0} stroke="var(--secondary)" strokeDasharray="3 3" />
              <Bar
                dataKey="score"
                radius={[4, 4, 0, 0]}
                animationDuration={600}
                animationEasing="ease-out"
              >
                {chartData.map((entry, index) => (
                  <Cell
                    key={`cell-${index}`}
                    fill={entry.score >= 0 ? "var(--success)" : "var(--danger)"}
                    opacity={0.85}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}
