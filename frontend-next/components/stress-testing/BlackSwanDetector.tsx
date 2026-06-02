"use client";

import { motion } from "framer-motion";
import { AlertTriangle, Eye, AlertCircle, BarChart3, Activity } from "lucide-react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { ScatterChart, Scatter, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ZAxis, Cell } from "recharts";
import type { BlackSwanData, WeaknessData, CorrelationData } from "@/types/stress-test";

interface Props {
  blackSwan: BlackSwanData | null;
  weakness: WeaknessData | null;
  correlation: CorrelationData | null;
  loading?: boolean;
}

export function BlackSwanDetector({ blackSwan, weakness, correlation, loading }: Props) {
  if (loading || !blackSwan || !weakness || !correlation) {
    return (
      <Card>
        <CardHeader><CardTitle>Black Swan Exposure Scanner</CardTitle></CardHeader>
        <CardContent>
          <div className="space-y-3 animate-pulse">
            <div className="h-16 bg-border/30 rounded-xl" />
            <div className="h-40 bg-border/30 rounded-xl" />
          </div>
        </CardContent>
      </Card>
    );
  }

  const scatterData = correlation.pairs.map(p => ({
    x: p.correlation,
    y: Math.abs(p.correlation),
    name: `${p.a}/${p.b}`,
    size: Math.abs(p.correlation) * 100,
  }));

  const allWeaknesses = [
    weakness.overconcentration,
    weakness.highBeta,
    weakness.lowLiquidity,
    weakness.correlatedHoldings,
    weakness.unstableSectors,
  ];

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Eye className="w-4 h-4 text-purple-400" />
          Black Swan & Weakness Scanner
        </CardTitle>
        <Badge variant={blackSwan.warningSeverity === 'critical' ? 'danger' : blackSwan.warningSeverity === 'high' ? 'warning' : 'info'}>
          {blackSwan.warningSeverity.toUpperCase()} RISK
        </Badge>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="grid grid-cols-2 gap-3">
          <div className="p-3 rounded-xl bg-danger/5 border border-danger/20">
            <p className="text-[10px] font-mono uppercase text-muted-foreground">Warning Severity</p>
            <p className="text-lg font-bold text-danger font-mono mt-1">{blackSwan.warningSeverity.toUpperCase()}</p>
          </div>
          <div className="p-3 rounded-xl bg-primary/5 border border-primary/20">
            <p className="text-[10px] font-mono uppercase text-muted-foreground">Confidence Score</p>
            <p className="text-lg font-bold text-primary font-mono mt-1">{blackSwan.confidenceScore}%</p>
          </div>
        </div>

        {blackSwan.impactedHoldings.length > 0 && (
          <div>
            <p className="text-xs font-semibold text-muted-foreground mb-2 font-mono uppercase tracking-wider">Impacted Holdings</p>
            <div className="flex flex-wrap gap-1.5">
              {blackSwan.impactedHoldings.map(h => (
                <Badge key={h} variant="danger" className="text-[10px]">{h}</Badge>
              ))}
            </div>
          </div>
        )}

        <div>
          <p className="text-xs font-semibold text-muted-foreground mb-2 font-mono uppercase tracking-wider">Concentration Bubbles</p>
          <div className="space-y-1.5">
            {blackSwan.concentrationBubbles.length > 0 ? blackSwan.concentrationBubbles.slice(0, 3).map((b, i) => (
              <div key={`${b.sector}-${i}`} className="flex items-center justify-between p-2 rounded-lg bg-amber-500/5 border border-amber-500/20">
                <span className="text-xs text-foreground">{b.sector}</span>
                <Badge variant="warning" className="text-[9px]">{b.severity}%</Badge>
              </div>
            )) : <p className="text-xs text-muted-foreground">No significant concentration detected</p>}
          </div>
        </div>

        <div>
          <p className="text-xs font-semibold text-muted-foreground mb-2 font-mono uppercase tracking-wider">Portfolio Weaknesses</p>
          <div className="space-y-1">
            {allWeaknesses.filter(w => w.detected).map(w => (
              <div key={w.detail} className="flex items-start gap-2 p-2 rounded-lg bg-danger/5 border border-danger/10">
                <AlertCircle className="w-3 h-3 text-danger mt-0.5 shrink-0" />
                <div>
                  <p className="text-xs text-foreground">{w.detail}</p>
                  <Badge variant={w.severity === 'high' ? 'danger' : 'warning'} className="text-[8px] px-1 py-0 mt-0.5">{w.severity}</Badge>
                </div>
              </div>
            ))}
            {allWeaknesses.filter(w => !w.detected).slice(0, 2).map(w => (
              <div key={w.detail} className="flex items-start gap-2 p-2 rounded-lg bg-success/5 border border-success/10">
                <Activity className="w-3 h-3 text-success mt-0.5 shrink-0" />
                <p className="text-xs text-success">{w.detail}</p>
              </div>
            ))}
          </div>
        </div>

        {weakness.insights.length > 0 && (
          <div>
            <p className="text-xs font-semibold text-muted-foreground mb-2 font-mono uppercase tracking-wider">Actionable Insights</p>
            <div className="space-y-1">
              {weakness.insights.map((insight, i) => (
                <div key={i} className="flex items-start gap-2 p-2 rounded-lg bg-primary/5 border border-primary/10">
                  <AlertTriangle className="w-3 h-3 text-primary mt-0.5 shrink-0" />
                  <p className="text-xs text-primary">{insight}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        <div>
          <p className="text-xs font-semibold text-muted-foreground mb-2 font-mono uppercase tracking-wider">Correlation Map</p>
          <div className="h-44">
            <ResponsiveContainer width="100%" height="100%">
              <ScatterChart>
                <CartesianGrid stroke="#1F2937" strokeDasharray="3 3" />
                <XAxis dataKey="x" name="Correlation" domain={[-1, 1]} stroke="#6B7280" fontSize={10} tickLine={false} axisLine={false} />
                <YAxis dataKey="y" name="Strength" domain={[0, 1]} stroke="#6B7280" fontSize={10} tickLine={false} axisLine={false} />
                <ZAxis dataKey="size" range={[30, 100]} />
                <Tooltip
                  contentStyle={{ background: '#0B1120', border: '1px solid #1E293B', borderRadius: '8px' }}
                  formatter={(value: any, name: any) => [(value as number).toFixed(2), name]}
                  labelFormatter={(l) => scatterData[Number(l)]?.name ?? ''}
                />
                <Scatter data={scatterData}>
                  {scatterData.map((d, i) => (
                    <Cell key={i} fill={d.x > 0.7 ? '#FF4D4D' : d.x > 0.4 ? '#FFC857' : d.x > 0 ? '#00E5FF' : '#00FF9C'} fillOpacity={0.6} />
                  ))}
                </Scatter>
              </ScatterChart>
            </ResponsiveContainer>
          </div>
          <p className="text-[10px] text-center text-muted-foreground mt-1 font-mono">
            Diversification Score: <span className="text-primary font-bold">{correlation.diversificationScore}/100</span>
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
