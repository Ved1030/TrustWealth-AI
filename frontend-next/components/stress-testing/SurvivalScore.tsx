"use client";

import { motion } from "framer-motion";
import { Shield, Award, AlertTriangle, Skull } from "lucide-react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import type { SurvivalScoreData } from "@/types/stress-test";

interface Props {
  data: SurvivalScoreData | null;
  loading?: boolean;
}

const levelConfig = {
  Fortress: { color: '#00FF9C', bg: 'rgba(0,255,156,0.1)', border: 'rgba(0,255,156,0.3)', icon: Shield },
  Stable: { color: '#00E5FF', bg: 'rgba(0,229,255,0.1)', border: 'rgba(0,229,255,0.3)', icon: Award },
  Vulnerable: { color: '#FFC857', bg: 'rgba(255,200,87,0.1)', border: 'rgba(255,200,87,0.3)', icon: AlertTriangle },
  Critical: { color: '#FF4D4D', bg: 'rgba(255,77,77,0.1)', border: 'rgba(255,77,77,0.3)', icon: Skull },
};

export function SurvivalScore({ data, loading }: Props) {
  if (loading || !data) {
    return (
      <div className="rounded-2xl border border-border bg-card/40 p-8">
        <div className="space-y-3 animate-pulse">
          <div className="w-32 h-6 bg-border/30 rounded mx-auto" />
          <div className="w-48 h-24 bg-border/30 rounded mx-auto" />
          <div className="grid grid-cols-4 gap-2">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="h-16 bg-border/30 rounded-xl" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  const config = levelConfig[data.level];
  const LevelIcon = config.icon;
  const factors = Object.entries(data.factors);

  return (
    <div className="rounded-2xl border overflow-hidden" style={{ borderColor: config.border, backgroundColor: config.bg }}>
      <div className="p-6 lg:p-8 text-center">
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.5, ease: "easeOut" }}
        >
          <LevelIcon className="w-12 h-12 mx-auto mb-3" style={{ color: config.color }} />
          <p className="text-[10px] font-mono uppercase tracking-widest text-muted-foreground mb-1">Portfolio Survival Score</p>
          <div className="relative inline-block">
            <svg className="w-32 h-32 -rotate-90" viewBox="0 0 120 120">
              <circle cx="60" cy="60" r="52" fill="none" stroke="#1E293B" strokeWidth="6" />
              <motion.circle
                cx="60" cy="60" r="52" fill="none"
                stroke={config.color}
                strokeWidth="6"
                strokeLinecap="round"
                strokeDasharray={`${(data.score / 100) * 327} 327`}
                initial={{ strokeDasharray: '0 327' }}
                animate={{ strokeDasharray: `${(data.score / 100) * 327} 327` }}
                transition={{ duration: 1.5, ease: "easeOut" }}
              />
            </svg>
            <div className="absolute inset-0 flex items-center justify-center">
              <div>
                <p className="text-4xl font-black font-mono" style={{ color: config.color }}>{data.score}</p>
                <p className="text-[9px] font-mono text-muted-foreground">/100</p>
              </div>
            </div>
          </div>
          <Badge
            variant={data.level === 'Fortress' ? 'success' : data.level === 'Stable' ? 'primary' : data.level === 'Vulnerable' ? 'warning' : 'danger'}
            className="mt-3 text-xs px-4 py-1"
          >
            {data.level.toUpperCase()}
          </Badge>
        </motion.div>
      </div>

      <div className="p-6 pt-0">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
          {factors.map(([key, value]) => (
            <motion.div
              key={key}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="p-3 rounded-xl bg-card border border-border/50"
            >
              <p className="text-[9px] font-mono uppercase text-muted-foreground mb-1">
                {key.replace(/([A-Z])/g, ' $1').trim()}
              </p>
              <div className="flex items-center gap-2">
                <div className="flex-1 h-1.5 bg-background rounded-full overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${value}%` }}
                    transition={{ duration: 1, delay: 0.3 }}
                    className="h-full rounded-full"
                    style={{
                      backgroundColor: value >= 80 ? '#00FF9C' : value >= 60 ? '#00E5FF' : value >= 40 ? '#FFC857' : '#FF4D4D',
                    }}
                  />
                </div>
                <span
                  className="text-xs font-bold font-mono"
                  style={{ color: value >= 80 ? '#00FF9C' : value >= 60 ? '#00E5FF' : value >= 40 ? '#FFC857' : '#FF4D4D' }}
                >
                  {value}
                </span>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
}
