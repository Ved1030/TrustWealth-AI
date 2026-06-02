"use client";

import { motion } from "framer-motion";
import { TrendingUp, Clock, Zap, Target } from "lucide-react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from "recharts";
import type { RecoveryData, CrisisTimelineData } from "@/types/stress-test";

interface Props {
  recovery: RecoveryData | null;
  timeline: CrisisTimelineData | null;
  loading?: boolean;
}

export function RecoveryIntelligence({ recovery, timeline, loading }: Props) {
  if (loading || !recovery || !timeline) {
    return (
      <Card>
        <CardHeader><CardTitle>Recovery Intelligence Engine</CardTitle></CardHeader>
        <CardContent>
          <div className="space-y-3 animate-pulse">
            <div className="h-16 bg-border/30 rounded-xl" />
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
          <TrendingUp className="w-4 h-4 text-success" />
          Recovery Intelligence Engine
        </CardTitle>
        <Badge variant="success">AI PROJECTION</Badge>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="p-3 rounded-xl bg-success/5 border border-success/20 text-center">
            <Clock className="w-4 h-4 text-success mx-auto mb-1" />
            <p className="text-2xl font-bold text-success font-mono">{recovery.recoveryMonths}</p>
            <p className="text-[10px] text-muted-foreground font-mono uppercase">Recovery Months</p>
          </div>
          <div className="p-3 rounded-xl bg-primary/5 border border-primary/20 text-center">
            <Target className="w-4 h-4 text-primary mx-auto mb-1" />
            <p className="text-2xl font-bold text-primary font-mono">{recovery.historicalProbability}%</p>
            <p className="text-[10px] text-muted-foreground font-mono uppercase">Recovery Probability</p>
          </div>
          <div className="p-3 rounded-xl bg-purple-500/5 border border-purple-500/20 text-center">
            <Zap className="w-4 h-4 text-purple-400 mx-auto mb-1" />
            <p className="text-2xl font-bold text-purple-400 font-mono">{recovery.reboundConfidence}%</p>
            <p className="text-[10px] text-muted-foreground font-mono uppercase">Rebound Confidence</p>
          </div>
          <div className="p-3 rounded-xl bg-amber-500/5 border border-amber-500/20 text-center">
            <TrendingUp className="w-4 h-4 text-amber-400 mx-auto mb-1" />
            <p className="text-2xl font-bold text-amber-400 font-mono">{recovery.strongestSectors[0]?.reboundStrength ?? 0}%</p>
            <p className="text-[10px] text-muted-foreground font-mono uppercase">Top Sector Strength</p>
          </div>
        </div>

        <div>
          <p className="text-xs font-semibold text-muted-foreground mb-3 font-mono uppercase tracking-wider">Fastest Recovery Holdings</p>
          <div className="space-y-1.5">
            {recovery.fastestRecovery.map((h, i) => (
              <motion.div
                key={`${h.symbol}-${i}`}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.1 }}
                className="flex items-center justify-between p-2.5 rounded-xl bg-card border border-border/50"
              >
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded-lg bg-success/10 border border-success/20 flex items-center justify-center">
                    <span className="text-[9px] font-bold text-success">{i + 1}</span>
                  </div>
                  <div>
                    <p className="text-xs font-bold text-foreground">{h.symbol}</p>
                    <p className="text-[10px] text-muted-foreground">{h.sector}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-xs font-mono font-bold text-success">{h.months}mo</p>
                  <p className="text-[9px] text-muted-foreground">recovery</p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>

        <div>
          <p className="text-xs font-semibold text-muted-foreground mb-3 font-mono uppercase tracking-wider">Strongest Sectors After Crisis</p>
          <div className="h-40">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={recovery.strongestSectors} layout="vertical">
                <CartesianGrid stroke="#1F2937" horizontal={false} strokeDasharray="3 3" />
                <XAxis type="number" domain={[0, 100]} stroke="#6B7280" fontSize={10} tickLine={false} axisLine={false} />
                <YAxis type="category" dataKey="sector" stroke="#6B7280" fontSize={10} tickLine={false} axisLine={false} width={60} />
                <Tooltip
                  contentStyle={{ background: '#0B1120', border: '1px solid #1E293B', borderRadius: '8px' }}
                  labelStyle={{ color: '#F8FAFC' }}
                />
                <Bar dataKey="reboundStrength" radius={[0, 4, 4, 0]}>
                  {recovery.strongestSectors.map((_, i) => (
                    <Cell key={i} fill={i === 0 ? '#00FF9C' : i === 1 ? '#00E5FF' : '#818CF8'} fillOpacity={0.7} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div>
          <p className="text-xs font-semibold text-muted-foreground mb-3 font-mono uppercase tracking-wider">Crisis Timeline</p>
          <div className="h-48">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={timeline.timelineChart}>
                <CartesianGrid stroke="#1F2937" vertical={false} strokeDasharray="3 3" />
                <XAxis dataKey="label" stroke="#6B7280" fontSize={10} tickLine={false} axisLine={false} />
                <YAxis stroke="#6B7280" fontSize={10} tickLine={false} axisLine={false} tickFormatter={(v) => `${v}%`} domain={[0, 100]} />
                <Tooltip
                  contentStyle={{ background: '#0B1120', border: '1px solid #1E293B', borderRadius: '8px' }}
                  labelStyle={{ color: '#F8FAFC' }}
                />
                <Bar dataKey="recovery" radius={[4, 4, 0, 0]}>
                  {timeline.timelineChart.map((_, i) => (
                    <Cell key={i} fill={timeline.timelineChart[i].recovery > 50 ? '#00FF9C' : '#FFC857'} fillOpacity={0.7} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
