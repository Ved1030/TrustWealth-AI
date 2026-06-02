"use client";

import { motion } from "framer-motion";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/Card";

interface RiskFactor {
  name: string;
  value: number;
  label: string;
}

interface RiskHeatmapProps {
  data?: RiskFactor[];
  loading?: boolean;
}

const defaultData: RiskFactor[] = [
  { name: "Volatility", value: 35, label: "Low" },
  { name: "Beta", value: 62, label: "Moderate" },
  { name: "Drawdown", value: 78, label: "High" },
  { name: "Correlation", value: 45, label: "Moderate" },
  { name: "Leverage", value: 20, label: "Low" },
  { name: "Concentration", value: 55, label: "Moderate" },
  { name: "Liquidity", value: 30, label: "Low" },
  { name: "Currency", value: 15, label: "Low" },
];

function getRiskColor(value: number): string {
  if (value < 30) return "var(--success)";
  if (value < 60) return "var(--warning)";
  return "var(--danger)";
}

function getRiskBg(value: number): string {
  if (value < 30) return "bg-success/10";
  if (value < 60) return "bg-warning/10";
  return "bg-danger/10";
}

export function RiskHeatmap({ data, loading }: RiskHeatmapProps) {
  const factors = data || defaultData;

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Risk Heatmap</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="h-20 bg-border/30 rounded-xl animate-pulse" />
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Risk Heatmap</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {factors.map((factor, i) => (
            <motion.div
              key={`${factor.name}-${i}`}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: i * 0.05 }}
              className={`rounded-xl p-4 border ${getRiskBg(factor.value)}`}
              style={{ borderColor: `${getRiskColor(factor.value)}20` }}
            >
              <p className="text-[11px] font-medium text-muted-foreground mb-2">
                {factor.name}
              </p>
              <div className="flex items-end justify-between">
                <div
                  className="h-2 rounded-full flex-1 mr-3 bg-border/50 overflow-hidden"
                >
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${factor.value}%` }}
                    transition={{ duration: 0.8, delay: i * 0.05 }}
                    className="h-full rounded-full"
                    style={{ backgroundColor: getRiskColor(factor.value) }}
                  />
                </div>
                <span
                  className="text-xs font-bold font-mono"
                  style={{ color: getRiskColor(factor.value) }}
                >
                  {factor.label}
                </span>
              </div>
            </motion.div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
