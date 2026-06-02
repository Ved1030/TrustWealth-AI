"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Brain, ChevronDown, ChevronUp, Lightbulb, BarChart3, TrendingUp, Shield } from "lucide-react";
import { clsx } from "clsx";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/Card";

interface ReasoningStep {
  factor: string;
  impact: "positive" | "negative" | "neutral";
  detail: string;
}

interface AIReasoningPanelProps {
  steps?: ReasoningStep[];
  loading?: boolean;
}

const defaultSteps: ReasoningStep[] = [
  { factor: "Market Regime", impact: "positive", detail: "Bullish regime detected with strong momentum indicators across sectors" },
  { factor: "Sentiment Analysis", impact: "positive", detail: "Social sentiment improving 12% week-over-week with positive news coverage" },
  { factor: "Risk Assessment", impact: "neutral", detail: "Moderate risk levels within acceptable range, no outlier exposures" },
  { factor: "Technical Indicators", impact: "positive", detail: "RSI at 62, MACD bullish crossover, above 50-day MA" },
  { factor: "Volatility Outlook", impact: "negative", detail: "Implied volatility elevated — consider position sizing" },
];

const impactColors = {
  positive: { text: "text-success", bg: "bg-success/5", border: "border-success/10", icon: TrendingUp },
  negative: { text: "text-danger", bg: "bg-danger/5", border: "border-danger/10", icon: Shield },
  neutral: { text: "text-warning", bg: "bg-warning/5", border: "border-warning/10", icon: BarChart3 },
};

export function AIReasoningPanel({ steps = defaultSteps, loading }: AIReasoningPanelProps) {
  const [expanded, setExpanded] = useState(true);

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>AI Reasoning</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-12 bg-border/30 rounded-xl animate-pulse" />
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2">
          <Brain size={16} className="text-primary" />
          <CardTitle>AI Reasoning</CardTitle>
        </div>
        <button
          onClick={() => setExpanded(!expanded)}
          className="flex items-center justify-center w-7 h-7 rounded-lg hover:bg-white/5 text-muted hover:text-foreground transition-all"
        >
          {expanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
        </button>
      </CardHeader>
      <AnimatePresence>
        {expanded && (
          <CardContent>
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="space-y-2"
            >
              {steps.map((step, i) => {
                const style = impactColors[step.impact];
                const Icon = style.icon;
                return (
                  <motion.div
                    key={step.factor}
                    initial={{ opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.05 }}
                    className={clsx(
                      "flex items-start gap-3 p-3 rounded-xl border",
                      style.bg, style.border
                    )}
                  >
                    <div className={clsx("p-1.5 rounded-lg shrink-0", style.bg)}>
                      <Icon size={14} className={style.text} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 mb-0.5">
                        <span className="text-xs font-bold text-foreground">{step.factor}</span>
                        <span className={clsx("text-[10px] font-semibold uppercase tracking-wider", style.text)}>
                          {step.impact}
                        </span>
                      </div>
                      <p className="text-[11px] text-muted-foreground leading-relaxed">
                        {step.detail}
                      </p>
                    </div>
                  </motion.div>
                );
              })}
            </motion.div>
          </CardContent>
        )}
      </AnimatePresence>
    </Card>
  );
}
