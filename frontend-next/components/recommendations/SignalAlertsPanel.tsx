"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Bell, TrendingUp, TrendingDown, Zap, Activity,
  Brain, BarChart3, X,
} from "lucide-react";
import { clsx } from "clsx";

interface SignalAlert {
  id: string;
  type: "breakout" | "sentiment" | "volume" | "upgrade" | "downgrade" | "momentum";
  symbol: string;
  message: string;
  timestamp: Date;
}

const signalIcons: Record<string, React.ElementType> = {
  breakout: Zap,
  sentiment: Brain,
  volume: Activity,
  upgrade: TrendingUp,
  downgrade: TrendingDown,
  momentum: BarChart3,
};

const signalColors: Record<string, string> = {
  breakout: "text-purple-400 bg-purple-500/10 border-purple-500/20",
  sentiment: "text-cyan-400 bg-cyan-500/10 border-cyan-500/20",
  volume: "text-blue-400 bg-blue-500/10 border-blue-500/20",
  upgrade: "text-emerald-400 bg-emerald-500/10 border-emerald-500/20",
  downgrade: "text-danger bg-danger/10 border-danger/20",
  momentum: "text-warning bg-warning/10 border-warning/20",
};

const SYMBOLS = ["RELIANCE", "TCS", "INFY", "HDFCBANK", "ICICIBANK", "SBIN", "LT", "TATAMOTORS", "BAJFINANCE", "WIPRO"];

const alertTemplates = [
  { type: "breakout" as const, msg: (s: string) => `Bullish breakout detected on ${s} with above-average volume` },
  { type: "sentiment" as const, msg: (s: string) => `${s} sentiment spike — positive social media momentum` },
  { type: "volume" as const, msg: (s: string) => `Volume accumulation pattern forming on ${s}` },
  { type: "upgrade" as const, msg: (s: string) => `AI upgraded ${s} to BUY signal` },
  { type: "downgrade" as const, msg: (s: string) => `AI downgraded ${s} to HOLD — risk factors increased` },
  { type: "momentum" as const, msg: (s: string) => `${s} momentum accelerating — RSI above 65` },
];

interface SignalAlertsPanelProps {
  loading?: boolean;
}

export default function SignalAlertsPanel({ loading }: SignalAlertsPanelProps) {
  const [alerts, setAlerts] = useState<SignalAlert[]>([
    {
      id: "initial-1",
      type: "upgrade",
      symbol: "RELIANCE",
      message: "AI upgraded RELIANCE to BUY signal",
      timestamp: new Date(),
    },
    {
      id: "initial-2",
      type: "momentum",
      symbol: "TCS",
      message: "TCS momentum accelerating — RSI above 65",
      timestamp: new Date(Date.now() - 120000),
    },
    {
      id: "initial-3",
      type: "breakout",
      symbol: "HDFCBANK",
      message: "Bullish breakout detected on HDFCBANK with above-average volume",
      timestamp: new Date(Date.now() - 300000),
    },
  ]);

  const [dismissed, setDismissed] = useState<Set<string>>(new Set());

  useEffect(() => {
    const interval = setInterval(() => {
      const template = alertTemplates[Math.floor(Math.random() * alertTemplates.length)];
      const symbol = SYMBOLS[Math.floor(Math.random() * SYMBOLS.length)];
      const alert: SignalAlert = {
        id: `signal-${Date.now()}`,
        type: template.type,
        symbol,
        message: template.msg(symbol),
        timestamp: new Date(),
      };
      setAlerts((prev) => [alert, ...prev].slice(0, 20));
    }, 8000);
    return () => clearInterval(interval);
  }, []);

  const visible = alerts.filter((a) => !dismissed.has(a.id));

  if (loading) {
    return (
      <div className="rounded-xl bg-card border border-border p-4 animate-pulse space-y-2">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="h-10 bg-white/5 rounded-lg" />
        ))}
      </div>
    );
  }

  return (
    <div className="rounded-xl bg-card border border-border overflow-hidden">
      <div className="p-3 border-b border-border/50">
        <div className="flex items-center gap-2">
          <Bell size={13} className="text-primary" />
          <span className="text-xs font-bold text-foreground">Realtime Signal Alerts</span>
          <span className="text-[10px] font-semibold text-primary bg-primary/10 px-1.5 py-0.5 rounded-full ml-auto">
            LIVE
          </span>
        </div>
      </div>
      <div className="divide-y divide-border/30 max-h-[300px] overflow-y-auto">
        <AnimatePresence initial={false}>
          {visible.slice(0, 8).map((alert) => {
            const Icon = signalIcons[alert.type] || Activity;
            const colorClass = signalColors[alert.type] || "text-muted-foreground bg-white/5 border-border";
            const ago = Math.floor((Date.now() - alert.timestamp.getTime()) / 1000);
            const agoStr = ago < 60 ? `${ago}s` : ago < 3600 ? `${Math.floor(ago / 60)}m` : `${Math.floor(ago / 3600)}h`;

            return (
              <motion.div
                key={alert.id}
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.2 }}
                className="flex items-start gap-2 px-3 py-2 group"
              >
                <div className={clsx("w-6 h-6 rounded-lg border flex items-center justify-center shrink-0", colorClass)}>
                  <Icon size={11} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[10px] text-foreground leading-relaxed">{alert.message}</p>
                  <span className="text-[8px] text-muted-foreground">{agoStr} ago</span>
                </div>
                <button
                  onClick={() => setDismissed((prev) => new Set(prev).add(alert.id))}
                  className="opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-foreground transition-all"
                >
                  <X size={10} />
                </button>
              </motion.div>
            );
          })}
        </AnimatePresence>
        {visible.length === 0 && (
          <div className="py-6 text-center">
            <Bell size={16} className="text-muted mx-auto mb-1" />
            <p className="text-[10px] text-muted-foreground">No active signals</p>
          </div>
        )}
      </div>
    </div>
  );
}
