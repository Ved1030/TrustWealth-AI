"use client";

import { motion } from "framer-motion";
import {
  Gauge, Activity, AlertTriangle,
} from "lucide-react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import type { MarketStressData, PanicIndicatorData } from "@/types/stress-test";

interface Props {
  marketStress: MarketStressData | null;
  panicIndicator: PanicIndicatorData | null;
  loading?: boolean;
}

const fearColors: Record<string, string> = {
  'Extreme Fear': '#FF4D4D',
  'Fear': '#FF8C00',
  'Neutral': '#FFC857',
  'Greed': '#00E5FF',
  'Extreme Greed': '#00FF9C',
};

const stressColors: Record<string, string> = {
  'Normal': '#00FF9C',
  'Elevated': '#FFC857',
  'High': '#FF8C00',
  'Extreme': '#FF4D4D',
};

export function MarketStressMeter({ marketStress, panicIndicator, loading }: Props) {
  if (loading || !marketStress || !panicIndicator) {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card><CardHeader><CardTitle>Live Market Stress Meter</CardTitle></CardHeader><CardContent><div className="h-40 animate-pulse bg-border/30 rounded-xl" /></CardContent></Card>
        <Card><CardHeader><CardTitle>Institutional Panic Indicator</CardTitle></CardHeader><CardContent><div className="h-40 animate-pulse bg-border/30 rounded-xl" /></CardContent></Card>
      </div>
    );
  }

  const stressGauge = [
    { label: 'VIX', value: marketStress.vixEquivalent, max: 50, unit: '', color: '#FFC857' },
    { label: 'Volatility', value: marketStress.volatility, max: 50, unit: '%', color: '#FF8C00' },
    { label: 'Bond Yields', value: marketStress.bondYields, max: 10, unit: '%', color: '#00E5FF' },
    { label: 'Liquidity', value: marketStress.liquidity, max: 100, unit: '', color: '#00FF9C', invert: true },
    { label: 'Inflation', value: marketStress.inflation, max: 10, unit: '%', color: '#FF4D4D' },
    { label: 'Momentum', value: Math.abs(marketStress.indexMomentum), max: 20, unit: '', color: '#818CF8' },
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Gauge className="w-4 h-4 text-primary" />
            Live Market Stress Meter
          </CardTitle>
          <Badge variant={marketStress.marketStressLevel === 'Extreme' ? 'danger' : marketStress.marketStressLevel === 'High' ? 'warning' : 'success'}>
            {marketStress.marketStressLevel}
          </Badge>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="p-3 rounded-xl bg-danger/5 border border-danger/20 text-center">
              <p className="text-[10px] font-mono uppercase text-muted-foreground">Panic Probability</p>
              <p className="text-2xl font-black text-danger font-mono">{marketStress.panicProbability}%</p>
            </div>
            <div className="p-3 rounded-xl bg-warning/5 border border-warning/20 text-center">
              <p className="text-[10px] font-mono uppercase text-muted-foreground">Crash Probability</p>
              <p className="text-2xl font-black text-warning font-mono">{marketStress.crashProbability}%</p>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-card border border-border/50 text-center">
            <p className="text-[10px] font-mono uppercase text-muted-foreground mb-1">Market Fear Level</p>
            <p className="text-lg font-black" style={{ color: fearColors[marketStress.fearLevel] }}>
              {marketStress.fearLevel}
            </p>
            <div className="h-2 bg-background rounded-full mt-2 overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${marketStress.panicProbability}%` }}
                className="h-full rounded-full"
                style={{ backgroundColor: fearColors[marketStress.fearLevel] }}
                transition={{ duration: 1 }}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            {stressGauge.map((g, i) => (
              <div key={`${g.label}-${i}`} className="flex items-center gap-2">
                <span className="text-[10px] font-mono text-muted-foreground w-16">{g.label}</span>
                <div className="flex-1 h-1.5 bg-background rounded-full overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${g.invert ? (1 - g.value / g.max) * 100 : (g.value / g.max) * 100}%` }}
                    className="h-full rounded-full"
                    style={{ backgroundColor: g.color }}
                    transition={{ duration: 1 }}
                  />
                </div>
                <span className="text-[10px] font-mono font-bold text-foreground">{g.value}{g.unit}</span>
              </div>
            ))}
          </div>

          <div className="p-3 rounded-xl bg-card border border-border/50">
            <p className="text-[10px] font-mono uppercase text-muted-foreground mb-2">Market Stress Level</p>
            <div className="flex gap-1">
              {['Normal', 'Elevated', 'High', 'Extreme'].map(level => (
                <div
                  key={level}
                  className={`flex-1 py-1.5 rounded-lg text-[9px] font-mono font-bold text-center border transition-all ${
                    marketStress.marketStressLevel === level
                      ? 'border-current scale-105'
                      : 'border-border/30 text-muted-foreground'
                  }`}
                  style={{ color: stressColors[level] || '#64748B', backgroundColor: `${stressColors[level] || '#64748B'}10` }}
                >
                  {level}
                </div>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-400" />
            Institutional Panic Indicator
          </CardTitle>
          <Badge variant={panicIndicator.panicScore > 70 ? 'danger' : panicIndicator.panicScore > 50 ? 'warning' : 'info'}>
            P{panicIndicator.panicScore}
          </Badge>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="p-3 rounded-xl bg-danger/5 border border-danger/20 text-center">
              <p className="text-[10px] font-mono uppercase text-muted-foreground">Panic Score</p>
              <p className={`text-2xl font-black font-mono ${panicIndicator.panicScore > 70 ? 'text-danger' : panicIndicator.panicScore > 50 ? 'text-warning' : 'text-success'}`}>
                {panicIndicator.panicScore}
              </p>
            </div>
            <div className="p-3 rounded-xl bg-primary/5 border border-primary/20 text-center">
              <p className="text-[10px] font-mono uppercase text-muted-foreground">Institutional Sentiment</p>
              <p className={`text-lg font-black ${
                panicIndicator.institutionalSentiment === 'Bullish' ? 'text-success' :
                panicIndicator.institutionalSentiment === 'Panic' ? 'text-danger' :
                panicIndicator.institutionalSentiment === 'Bearish' ? 'text-warning' : 'text-primary'
              }`}>
                {panicIndicator.institutionalSentiment}
              </p>
            </div>
          </div>

          <div className="space-y-2">
            <div className="p-2.5 rounded-lg bg-card border border-border/50">
              <div className="flex justify-between items-center mb-1">
                <span className="text-xs font-mono text-muted-foreground">FII Selling (₹Cr)</span>
                <span className="text-xs font-mono font-bold text-danger">{panicIndicator.fiiSelling.toLocaleString('en-IN')}</span>
              </div>
              <div className="h-1.5 bg-background rounded-full overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${Math.min(100, (panicIndicator.fiiSelling / 2000) * 100)}%` }}
                  className="h-full rounded-full bg-danger"
                  transition={{ duration: 1 }}
                />
              </div>
            </div>

            <div className="p-2.5 rounded-lg bg-card border border-border/50">
              <div className="flex justify-between items-center mb-1">
                <span className="text-xs font-mono text-muted-foreground">Unusual Options Activity</span>
                <span className="text-xs font-mono font-bold text-warning">{panicIndicator.unusualOptionsActivity}%</span>
              </div>
              <div className="h-1.5 bg-background rounded-full overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${panicIndicator.unusualOptionsActivity}%` }}
                  className="h-full rounded-full bg-warning"
                  transition={{ duration: 1 }}
                />
              </div>
            </div>

            <div className="p-2.5 rounded-lg bg-card border border-border/50">
              <div className="flex justify-between items-center mb-1">
                <span className="text-xs font-mono text-muted-foreground">Volume Spikes</span>
                <span className="text-xs font-mono font-bold text-orange-400">{panicIndicator.volumeSpikes}%</span>
              </div>
              <div className="h-1.5 bg-background rounded-full overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${panicIndicator.volumeSpikes}%` }}
                  className="h-full rounded-full bg-orange-400"
                  transition={{ duration: 1 }}
                />
              </div>
            </div>

            <div className="p-2.5 rounded-lg bg-card border border-border/50">
              <div className="flex justify-between items-center mb-1">
                <span className="text-xs font-mono text-muted-foreground">Market Fear</span>
                <span className="text-xs font-mono font-bold text-rose-400">{panicIndicator.marketFear}%</span>
              </div>
              <div className="h-1.5 bg-background rounded-full overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${panicIndicator.marketFear}%` }}
                  className="h-full rounded-full bg-rose-400"
                  transition={{ duration: 1 }}
                />
              </div>
            </div>

            <div className="p-2.5 rounded-lg bg-card border border-border/50">
              <div className="flex justify-between items-center mb-1">
                <span className="text-xs font-mono text-muted-foreground">Liquidity Stress</span>
                <span className="text-xs font-mono font-bold" style={{ color: panicIndicator.liquidityStress > 70 ? '#FF4D4D' : panicIndicator.liquidityStress > 50 ? '#FFC857' : '#00FF9C' }}>
                  {panicIndicator.liquidityStress}%
                </span>
              </div>
              <div className="h-1.5 bg-background rounded-full overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${panicIndicator.liquidityStress}%` }}
                  className="h-full rounded-full"
                  style={{ backgroundColor: panicIndicator.liquidityStress > 70 ? '#FF4D4D' : panicIndicator.liquidityStress > 50 ? '#FFC857' : '#00FF9C' }}
                  transition={{ duration: 1 }}
                />
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
