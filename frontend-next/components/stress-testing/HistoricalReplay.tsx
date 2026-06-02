"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { History, Calendar, Clock } from "lucide-react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import type { HistoricalReplay as HistoricalReplayType } from "@/types/stress-test";

interface Props {
  data: HistoricalReplayType[];
  loading?: boolean;
}

export function HistoricalReplay({ data, loading }: Props) {
  const [selected, setSelected] = useState(0);

  if (loading || data.length === 0) {
    return (
      <Card>
        <CardHeader><CardTitle>Historical Replay Engine</CardTitle></CardHeader>
        <CardContent>
          <div className="space-y-3 animate-pulse">
            <div className="h-12 bg-border/30 rounded-xl" />
            <div className="h-40 bg-border/30 rounded-xl" />
          </div>
        </CardContent>
      </Card>
    );
  }

  const replay = data[selected];

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <History className="w-4 h-4 text-amber-400" />
          Historical Replay Engine
        </CardTitle>
        <Badge variant="warning">PAST CRASHES</Badge>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
          {data.map((r, i) => (
            <button
              key={`${r.event}-${i}`}
              onClick={() => setSelected(i)}
              className={`shrink-0 px-3 py-2 rounded-xl text-xs font-mono font-bold border transition-all ${
                selected === i
                  ? 'bg-danger/10 border-danger/30 text-danger'
                  : 'bg-card border-border/50 text-muted-foreground hover:border-border'
              }`}
            >
              {r.event} ({r.year})
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="p-3 rounded-xl bg-danger/5 border border-danger/20 text-center">
            <TrendingDown className="w-4 h-4 text-danger mx-auto mb-1" />
            <p className="text-xl font-bold text-danger font-mono">{replay.drawdown}%</p>
            <p className="text-[9px] text-muted-foreground font-mono uppercase">Drawdown</p>
          </div>
          <div className="p-3 rounded-xl bg-warning/5 border border-warning/20 text-center">
            <TrendingDown className="w-4 h-4 text-warning mx-auto mb-1" />
            <p className="text-xl font-bold text-warning font-mono">{replay.peakDamage}%</p>
            <p className="text-[9px] text-muted-foreground font-mono uppercase">Peak Damage</p>
          </div>
          <div className="p-3 rounded-xl bg-primary/5 border border-primary/20 text-center">
            <Clock className="w-4 h-4 text-primary mx-auto mb-1" />
            <p className="text-xl font-bold text-primary font-mono">{replay.recoveryTimeline}mo</p>
            <p className="text-[9px] text-muted-foreground font-mono uppercase">Recovery</p>
          </div>
          <div className="p-3 rounded-xl bg-success/5 border border-success/20 text-center">
            <Calendar className="w-4 h-4 text-success mx-auto mb-1" />
            <p className="text-sm font-bold text-success font-mono">{replay.recoveryDate}</p>
            <p className="text-[9px] text-muted-foreground font-mono uppercase">Recovered By</p>
          </div>
        </div>

        <div className="h-48">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={replay.timelineData}>
              <defs>
                <linearGradient id="replayGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#FF4D4D" stopOpacity={0.4} />
                  <stop offset="95%" stopColor="#FF4D4D" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke="#1F2937" vertical={false} strokeDasharray="3 3" />
              <XAxis dataKey="month" stroke="#6B7280" fontSize={10} tickLine={false} axisLine={false} />
              <YAxis domain={[-100, 0]} stroke="#6B7280" fontSize={10} tickLine={false} axisLine={false} tickFormatter={(v) => `${v}%`} />
              <Tooltip
                contentStyle={{ background: '#0B1120', border: '1px solid #1E293B', borderRadius: '8px' }}
                labelStyle={{ color: '#F8FAFC' }}
                formatter={(value: any) => [`${value}%`, 'Portfolio Impact']}
              />
              <Area type="monotone" dataKey="value" stroke="#FF4D4D" strokeWidth={2} fill="url(#replayGrad)" animationDuration={600} />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <p className="text-[10px] text-muted-foreground text-center italic">
          How your current portfolio would have performed during the {replay.event}
        </p>
      </CardContent>
    </Card>
  );
}
