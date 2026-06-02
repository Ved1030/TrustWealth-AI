"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import {
  Shield, ArrowRight,
  GitBranch, Ban, Wallet, RefreshCw, Gem,
} from "lucide-react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import type { DefenseAction, DefensiveAsset, HedgeSimulation } from "@/types/stress-test";

interface Props {
  actions: DefenseAction[];
  defensiveAssets: DefensiveAsset[];
  hedgeSimulation: HedgeSimulation | null;
  loading?: boolean;
}

const urgencyColors: Record<string, string> = {
  low: '#64748B',
  medium: '#FFC857',
  high: '#FF8C00',
  critical: '#FF4D4D',
};

const actionIcons: Record<string, React.ReactNode> = {
  'Reduce Exposure': <Ban className="w-3.5 h-3.5" />,
  'Hedge': <GitBranch className="w-3.5 h-3.5" />,
  'Rotate Sectors': <RefreshCw className="w-3.5 h-3.5" />,
  'Increase Cash': <Wallet className="w-3.5 h-3.5" />,
  'Buy Defensive Sectors': <Shield className="w-3.5 h-3.5" />,
  'Add Gold ETF': <Gem className="w-3.5 h-3.5" />,
};

export function DefenseCenter({ actions, defensiveAssets, hedgeSimulation, loading }: Props) {
  const [showHedge, setShowHedge] = useState(false);

  if (loading) {
    return (
      <Card>
        <CardHeader><CardTitle>AI Defense Center</CardTitle></CardHeader>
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
          <Shield className="w-4 h-4 text-warning" />
          AI Defense Center
        </CardTitle>
        <Badge variant="warning">RECOMMENDATIONS</Badge>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="space-y-2">
          {actions.map((a, i) => (
            <motion.div
              key={`${a.action}-${i}`}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.08 }}
              className="p-3 rounded-xl bg-card border border-border/60 hover:border-border transition-all"
            >
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <span style={{ color: urgencyColors[a.urgency] }}>{actionIcons[a.action]}</span>
                  <span className="text-sm font-bold text-foreground">{a.action}</span>
                </div>
                <Badge
                  variant={a.urgency === 'critical' ? 'danger' : a.urgency === 'high' ? 'warning' : a.urgency === 'medium' ? 'info' : 'default'}
                  className="text-[9px] px-1.5 py-0.5"
                >
                  {a.urgency.toUpperCase()}
                </Badge>
              </div>
              <p className="text-[11px] text-muted-foreground mb-2">{a.detail}</p>
              <div className="flex gap-3 text-[10px] font-mono">
                <span className="text-danger">Risk -{a.riskReduction}%</span>
                <span className="text-success">Improve +{a.expectedImprovement}%</span>
              </div>
            </motion.div>
          ))}
        </div>

        <div>
          <button
            onClick={() => setShowHedge(!showHedge)}
            className="w-full p-3 rounded-xl bg-primary/5 border border-primary/20 flex items-center justify-between hover:bg-primary/10 transition-colors"
          >
            <span className="text-xs font-bold text-primary font-mono uppercase tracking-wider">Smart Hedge Simulator</span>
            <ArrowRight className={`w-4 h-4 text-primary transition-transform ${showHedge ? 'rotate-90' : ''}`} />
          </button>
          {showHedge && hedgeSimulation && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              className="mt-3 space-y-3"
            >
              <div className="p-3 rounded-xl bg-card border border-border/50">
                <p className="text-xs font-bold text-foreground mb-2">
                  What if you added <span className="text-primary">{hedgeSimulation.assetName}</span> ({hedgeSimulation.allocation}%)?
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {hedgeSimulation.beforeAfter.map((ba, i2) => (
                    <div key={`${ba.metric}-${i2}`} className="p-2 rounded-lg bg-background border border-border/30">
                      <p className="text-[9px] text-muted-foreground font-mono uppercase">{ba.metric}</p>
                      <div className="flex items-center gap-1 mt-0.5">
                        <span className="text-[10px] text-danger line-through">{ba.before}{ba.unit}</span>
                        <ArrowRight className="w-3 h-3 text-success" />
                        <span className="text-xs font-bold text-success">{ba.after}{ba.unit}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>
          )}
        </div>

        <div>
          <p className="text-xs font-semibold text-muted-foreground mb-3 font-mono uppercase tracking-wider">Defensive Rotation Candidates</p>
          <div className="grid grid-cols-2 gap-2">
            {defensiveAssets.map((da, i) => (
              <div key={`${da.name}-${i}`} className="p-2.5 rounded-xl bg-card border border-border/50">
                <p className="text-xs font-bold text-foreground">{da.name}</p>
                <p className="text-[9px] text-muted-foreground font-mono">{da.symbol}</p>
                <div className="flex gap-2 mt-1.5 text-[9px] font-mono">
                  <span className="text-success">R{da.expectedResilience}</span>
                  <span className="text-primary">H{da.hedgeEfficiency}</span>
                  <span className="text-warning">P{da.rotationProbability}%</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
