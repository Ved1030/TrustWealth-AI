"use client";

import { motion } from "framer-motion";
import { TrendingUp, TrendingDown, Activity } from "lucide-react";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";

export function TrustTimeline({ data }: { data: { date: string; score: number; event?: string }[] }) {
  if (!data?.length) return null;
  return (
    <div className="rounded-2xl border border-border glass p-6">
      <div className="flex items-center gap-2 mb-4">
        <Activity size={14} className="text-primary" />
        <h3 className="text-sm font-bold text-foreground">Trust Timeline Intelligence</h3>
      </div>
      <div className="h-[250px]">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data}>
            <defs>
              <linearGradient id="trustTimelineGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="var(--primary)" stopOpacity={0.3} />
                <stop offset="95%" stopColor="var(--primary)" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
            <XAxis dataKey="date" stroke="var(--muted)" tick={{ fill: "var(--muted-foreground)", fontSize: 10 }} tickLine={false} axisLine={false} />
            <YAxis domain={[0, 100]} stroke="var(--muted)" tick={{ fill: "var(--muted-foreground)", fontSize: 10 }} tickLine={false} axisLine={false} />
            <Tooltip content={({ active, payload, label }) => {
              if (!active || !payload?.length) return null;
              return (
                <div className="glass-strong rounded-xl border border-border p-3 shadow-xl">
                  <p className="text-[10px] font-mono text-muted-foreground mb-1">{label}</p>
                  <p className="text-sm font-bold text-primary font-mono">{payload[0].value}/100</p>
                  {data.find(d => d.date === label)?.event && (
                    <p className="text-[10px] text-warning mt-1">{data.find(d => d.date === label)?.event}</p>
                  )}
                </div>
              );
            }} />
            <Area type="monotone" dataKey="score" stroke="var(--primary)" strokeWidth={2} fillOpacity={1} fill="url(#trustTimelineGrad)" dot={{ r: 3, fill: "var(--primary)" }} />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
