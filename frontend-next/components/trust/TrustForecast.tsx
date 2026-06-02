"use client";

import { motion } from "framer-motion";
import { TrendingUp, TrendingDown, LineChart } from "lucide-react";
import { AreaChart, Area, XAxis, YAxis, ResponsiveContainer } from "recharts";
import type { TrustForecast as TrustForecastType } from "@/types/trust";

export function TrustForecast({ data }: { data: TrustForecastType }) {
  const chartData = [
    { label: "Now", score: data.currentScore },
    { label: "6 Mo", score: data.forecast6Months },
    { label: "1 Yr", score: data.forecast1Year },
  ];
  return (
    <div className="rounded-2xl border border-border glass p-6">
      <div className="flex items-center gap-2 mb-4">
        <LineChart size={14} className="text-primary" />
        <h3 className="text-sm font-bold text-foreground">AI Trust Forecasting</h3>
        <div className="flex items-center gap-1 ml-auto">
          {data.trend === "improving" ? <TrendingUp size={14} className="text-success" /> : <TrendingDown size={14} className="text-danger" />}
          <span className={`text-[10px] font-mono font-bold ${data.trend === "improving" ? "text-success" : "text-danger"}`}>{data.trend}</span>
        </div>
      </div>
      <div className="h-[120px]">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={chartData}>
            <defs>
              <linearGradient id="forecastGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="var(--primary)" stopOpacity={0.3} />
                <stop offset="95%" stopColor="var(--primary)" stopOpacity={0} />
              </linearGradient>
            </defs>
            <XAxis dataKey="label" stroke="var(--muted)" tick={{ fill: "var(--muted-foreground)", fontSize: 10 }} tickLine={false} axisLine={false} />
            <YAxis domain={[0, 100]} hide />
            <Area type="monotone" dataKey="score" stroke="var(--primary)" strokeWidth={2} fillOpacity={1} fill="url(#forecastGrad)" dot={{ r: 4, fill: "var(--primary)" }} />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
