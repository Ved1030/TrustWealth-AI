"use client";

import { motion } from "framer-motion";
import { Clock, Activity } from "lucide-react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import type { CrisisTimelineData } from "@/types/stress-test";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";

interface Props {
  data: CrisisTimelineData | null;
  loading?: boolean;
}

export function CrisisTimeline({ data, loading }: Props) {
  if (loading || !data) {
    return (
      <Card>
        <CardHeader><CardTitle>AI Crisis Timeline</CardTitle></CardHeader>
        <CardContent>
          <div className="space-y-3 animate-pulse">
            <div className="h-40 bg-border/30 rounded-xl" />
          </div>
        </CardContent>
      </Card>
    );
  }

  const timelinePoints = [
    { label: 'Day 1', ...data.day1 },
    { label: 'Week 1', ...data.week1 },
    { label: 'Month 1', ...data.month1 },
    { label: 'Month 3', ...data.month3 },
    { label: 'Month 6', ...data.month6 },
  ];

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Clock className="w-4 h-4 text-cyan" />
          AI Crisis Timeline
        </CardTitle>
        <Badge variant="info">PROJECTION</Badge>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="grid grid-cols-5 gap-2">
          {timelinePoints.map((tp, i) => (
            <motion.div
              key={`${tp.label}-${i}`}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.08 }}
              className="p-2 rounded-xl bg-card border border-border/50 text-center"
            >
              <p className="text-[9px] font-mono text-muted-foreground">{tp.label}</p>
              <div className="mt-1 space-y-0.5">
                <div className="flex items-center justify-center gap-0.5">
                  <TrendingDown className="w-2.5 h-2.5 text-danger" />
                  <span className="text-[9px] font-mono font-bold text-danger">{(100 - tp.recovery).toFixed(0)}%</span>
                </div>
                <div className="flex items-center justify-center gap-0.5">
                  <Activity className="w-2.5 h-2.5 text-warning" />
                  <span className="text-[8px] font-mono text-warning">{tp.volatility.toFixed(1)}</span>
                </div>
                <div className="w-full h-0.5 bg-background rounded-full mt-1 overflow-hidden">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${tp.damageStabilization}%`,
                      backgroundColor: tp.damageStabilization > 50 ? '#00FF9C' : '#FFC857',
                    }}
                  />
                </div>
              </div>
            </motion.div>
          ))}
        </div>

        <div className="h-48">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data.timelineChart}>
              <defs>
                <linearGradient id="valueGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#00E5FF" stopOpacity={0.4} />
                  <stop offset="95%" stopColor="#00E5FF" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="recoveryGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#00FF9C" stopOpacity={0.4} />
                  <stop offset="95%" stopColor="#00FF9C" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke="#1F2937" vertical={false} strokeDasharray="3 3" />
              <XAxis dataKey="label" stroke="#6B7280" fontSize={10} tickLine={false} axisLine={false} />
              <YAxis yAxisId="left" stroke="#6B7280" fontSize={10} tickLine={false} axisLine={false} />
              <YAxis yAxisId="right" orientation="right" domain={[0, 100]} stroke="#6B7280" fontSize={10} tickLine={false} axisLine={false} tickFormatter={(v) => `${v}%`} />
              <Tooltip
                contentStyle={{ background: '#0B1120', border: '1px solid #1E293B', borderRadius: '8px' }}
                labelStyle={{ color: '#F8FAFC' }}
              />
              <Area yAxisId="left" type="monotone" dataKey="value" stroke="#00E5FF" strokeWidth={2} fill="url(#valueGrad)" />
              <Area yAxisId="right" type="monotone" dataKey="recovery" stroke="#00FF9C" strokeWidth={2} fill="url(#recoveryGrad)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}
