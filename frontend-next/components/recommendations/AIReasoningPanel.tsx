"use client";

import { motion } from "framer-motion";
import {
  TrendingUp, TrendingDown, Minus, Brain, Sparkles,
  Activity, Shield, BarChart3, Zap, Target,
} from "lucide-react";

interface AIReasoningPanelProps {
  reasoning: string;
  signals: string[];
}

const signalIcons: Record<string, React.ElementType> = {
  "Bullish Momentum": TrendingUp,
  "Low Risk": Shield,
  "Positive Sentiment": Brain,
  "Breakout Detected": Zap,
  "Institutional Buying": BarChart3,
  "High Confidence": Sparkles,
  "Earnings Growth": TrendingUp,
  "Volume Accumulation": Activity,
  "Technical Strength": BarChart3,
  "Sector Leadership": Target,
  "Value Opportunity": TrendingUp,
  "Dividend Growth": TrendingUp,
  "Oversold Bounce": TrendingUp,
  "Trend Reversal": Activity,
  "Momentum Acceleration": Zap,
  "Earnings Concern": TrendingDown,
  "Technical Weakness": TrendingDown,
  "Sector Headwind": TrendingDown,
  "Distribution Day": TrendingDown,
};

export default function AIReasoningPanel({
  reasoning,
  signals,
}: AIReasoningPanelProps) {
  return (
    <div className="space-y-3">
      <div className="flex items-start gap-2">
        <Brain size={14} className="text-primary mt-0.5 shrink-0" />
        <p className="text-[11px] text-muted-foreground leading-relaxed">
          {reasoning}
        </p>
      </div>
      {signals.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {signals.map((signal, i) => {
            const Icon = signalIcons[signal] || Activity;
            return (
              <motion.span
                key={signal}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: i * 0.05 }}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-primary/5 border border-primary/10 text-[10px] font-medium text-primary"
              >
                <Icon size={10} />
                {signal}
              </motion.span>
            );
          })}
        </div>
      )}
    </div>
  );
}
