"use client";

import { motion } from "framer-motion";
import { Activity } from "lucide-react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import type { SectorShockData } from "@/types/stress-test";
import { getSectorColor } from "@/services/stress-test";
import {
  RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis,
  Radar, ResponsiveContainer, Tooltip,
} from "recharts";

interface Props {
  data: SectorShockData[];
  loading?: boolean;
}

export function SectorShockMatrix({ data, loading }: Props) {
  if (loading || data.length === 0) {
    return (
      <Card>
        <CardHeader><CardTitle>Sector Shock Matrix</CardTitle></CardHeader>
        <CardContent>
          <div className="space-y-3 animate-pulse">
            <div className="h-48 bg-border/30 rounded-xl" />
          </div>
        </CardContent>
      </Card>
    );
  }

  const radarData = data.map(s => ({
    sector: s.sector,
    'Recession Survival': s.recessionSurvival,
    'Crash Vulnerability': 100 - s.crashVulnerability,
    'Recovery Strength': s.recoveryStrength,
    'Inflation Resil': 100 - s.inflationSensitivity,
  }));

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Activity className="w-4 h-4 text-primary" />
          Sector Shock Matrix
        </CardTitle>
        <Badge variant="info">SECTOR ANALYSIS</Badge>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-2">
          {data.map((s, i) => (
            <motion.div
              key={`${s.sector}-${i}`}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="p-2.5 rounded-xl border"
              style={{ borderColor: `${getSectorColor(s.sector)}30`, backgroundColor: `${getSectorColor(s.sector)}08` }}
            >
              <p className="text-[10px] font-bold text-foreground mb-1.5" style={{ color: getSectorColor(s.sector) }}>
                {s.sector}
              </p>
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[9px]">
                  <span className="text-muted-foreground">Survival</span>
                  <div className="flex items-center gap-1">
                    <div className="w-12 h-1 bg-background rounded-full overflow-hidden">
                      <div className="h-full rounded-full bg-success" style={{ width: `${s.recessionSurvival}%` }} />
                    </div>
                    <span className="font-mono font-bold text-success">{s.recessionSurvival}</span>
                  </div>
                </div>
                <div className="flex items-center justify-between text-[9px]">
                  <span className="text-muted-foreground">Inflation</span>
                  <div className="flex items-center gap-1">
                    <div className="w-12 h-1 bg-background rounded-full overflow-hidden">
                      <div className="h-full rounded-full bg-warning" style={{ width: `${s.inflationSensitivity}%` }} />
                    </div>
                    <span className="font-mono font-bold text-warning">{s.inflationSensitivity}</span>
                  </div>
                </div>
                <div className="flex items-center justify-between text-[9px]">
                  <span className="text-muted-foreground">Crash</span>
                  <div className="flex items-center gap-1">
                    <div className="w-12 h-1 bg-background rounded-full overflow-hidden">
                      <div className="h-full rounded-full bg-danger" style={{ width: `${s.crashVulnerability}%` }} />
                    </div>
                    <span className="font-mono font-bold text-danger">{s.crashVulnerability}</span>
                  </div>
                </div>
                <div className="flex items-center justify-between text-[9px]">
                  <span className="text-muted-foreground">Recovery</span>
                  <div className="flex items-center gap-1">
                    <div className="w-12 h-1 bg-background rounded-full overflow-hidden">
                      <div className="h-full rounded-full bg-primary" style={{ width: `${s.recoveryStrength}%` }} />
                    </div>
                    <span className="font-mono font-bold text-primary">{s.recoveryStrength}</span>
                  </div>
                </div>
              </div>
            </motion.div>
          ))}
        </div>

        {data.length >= 3 && (
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={radarData}>
                <PolarGrid stroke="#1E293B" />
                <PolarAngleAxis dataKey="sector" tick={{ fill: '#6B7280', fontSize: 9 }} />
                <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fill: '#6B7280', fontSize: 8 }} />
                <Tooltip
                  contentStyle={{ background: '#0B1120', border: '1px solid #1E293B', borderRadius: '8px' }}
                  labelStyle={{ color: '#F8FAFC' }}
                />
                <Radar name="Recession Survival" dataKey="Recession Survival" stroke="#00FF9C" fill="#00FF9C" fillOpacity={0.1} />
                <Radar name="Recovery Strength" dataKey="Recovery Strength" stroke="#00E5FF" fill="#00E5FF" fillOpacity={0.1} />
                <Radar name="Crash Vulnerability" dataKey="Crash Vulnerability" stroke="#FFC857" fill="#FFC857" fillOpacity={0.1} />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
