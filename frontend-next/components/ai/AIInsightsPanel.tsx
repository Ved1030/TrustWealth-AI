"use client";

import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Brain,
  ChevronDown,
  ChevronUp,
  Sparkles,
  Shield,
  TrendingUp,
  TrendingDown,
  Info,
  AlertTriangle,
  CheckCircle,
} from "lucide-react";
import { clsx } from "clsx";
import { Badge } from "@/components/ui/Badge";

interface Insight {
  type: "positive" | "negative" | "info" | "warning";
  message: string;
}

interface AIInsightsPanelProps {
  symbol?: string;
  insights?: Insight[];
  recommendation?: string;
  confidence?: number;
  trustScore?: number;
  loading?: boolean;
  className?: string;
}

const defaultInsights: Insight[] = [
  { type: "positive", message: "Sentiment improving — bullish momentum building" },
  { type: "positive", message: "Volatility reducing — risk profile stabilizing" },
  { type: "info", message: "Bullish regime detected — favorable market conditions" },
  { type: "info", message: "RSI indicates healthy momentum without overbought conditions" },
  { type: "warning", message: "Global macroeconomic factors remain uncertain" },
];

const insightIcons = {
  positive: CheckCircle,
  negative: AlertTriangle,
  info: Info,
  warning: AlertTriangle,
};

const insightStyles: Record<string, { icon: string; bg: string; border: string }> = {
  positive: { icon: "text-success", bg: "bg-success/5", border: "border-success/10" },
  negative: { icon: "text-danger", bg: "bg-danger/5", border: "border-danger/10" },
  info: { icon: "text-primary", bg: "bg-primary/5", border: "border-primary/10" },
  warning: { icon: "text-warning", bg: "bg-warning/5", border: "border-warning/10" },
};

const badgeVariant: Record<string, "success" | "danger" | "warning"> = {
  BUY: "success",
  SELL: "danger",
  HOLD: "warning",
};

function TypingText({ text, speed = 30, onComplete }: { text: string; speed?: number; onComplete?: () => void }) {
  const [displayed, setDisplayed] = useState("");
  const indexRef = useRef(0);

  useEffect(() => {
    indexRef.current = 0;
    setDisplayed("");
    const interval = setInterval(() => {
      if (indexRef.current < text.length) {
        setDisplayed(text.slice(0, indexRef.current + 1));
        indexRef.current++;
      } else {
        clearInterval(interval);
        onComplete?.();
      }
    }, speed);
    return () => clearInterval(interval);
  }, [text, speed, onComplete]);

  return (
    <span>
      {displayed}
      {displayed.length < text.length && (
        <span className="inline-block w-[2px] h-[14px] bg-primary ml-0.5 animate-cursor align-text-top" />
      )}
    </span>
  );
}

export function AIInsightsPanel({
  symbol = "RELIANCE",
  insights = defaultInsights,
  recommendation = "HOLD",
  confidence = 78,
  trustScore = 72,
  loading = false,
  className,
}: AIInsightsPanelProps) {
  const [expanded, setExpanded] = useState(true);
  const [typingDone, setTypingDone] = useState(false);

  const mainInsight = `AI recommends ${recommendation} on ${symbol} based on multi-factor analysis combining risk metrics, sentiment signals, and market regime detection.`;

  if (loading) {
    return (
      <div className={clsx("rounded-2xl border border-border bg-card/40 p-6", className)}>
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-xl bg-border animate-pulse" />
          <div className="space-y-1.5 flex-1">
            <div className="h-4 w-32 bg-border rounded animate-pulse" />
            <div className="h-3 w-20 bg-border rounded animate-pulse" />
          </div>
        </div>
        <div className="space-y-2">
          <div className="h-3 bg-border rounded animate-pulse w-full" />
          <div className="h-3 bg-border rounded animate-pulse w-3/4" />
          <div className="h-3 bg-border rounded animate-pulse w-5/6" />
        </div>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      className={clsx(
        "rounded-2xl border border-primary/10 bg-card/40 backdrop-blur-sm overflow-hidden",
        "hover:border-primary/20 transition-all duration-300 relative",
        className
      )}
    >
      <div className="absolute inset-0 bg-gradient-to-br from-primary/[0.02] to-transparent pointer-events-none" />

      <div className="p-5 relative">
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="relative">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary/10 to-success/10 border border-primary/20 flex items-center justify-center">
                <Brain size={18} className="text-primary" />
              </div>
              <div className="absolute -top-0.5 -right-0.5 w-3 h-3">
                <div className="absolute inset-0 rounded-full bg-primary animate-ping opacity-20" />
                <div className="absolute inset-0.5 rounded-full bg-primary" />
              </div>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-bold text-foreground">AI Intelligence</h3>
                <Sparkles size={12} className="text-warning" />
              </div>
              <p className="text-[11px] text-muted font-medium">
                Analyzing {symbol}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Badge variant={badgeVariant[recommendation] || "warning"}>
              {recommendation}
            </Badge>
            <button
              onClick={() => setExpanded(!expanded)}
              className="flex items-center justify-center w-7 h-7 rounded-lg hover:bg-white/5 text-muted hover:text-foreground transition-all"
            >
              {expanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
            </button>
          </div>
        </div>

        <div className="space-y-3 mb-4">
          <div className="p-3 rounded-xl bg-primary/5 border border-primary/10">
            <p className="text-sm text-foreground/90 leading-relaxed font-medium">
              <TypingText
                text={mainInsight}
                speed={20}
                onComplete={() => setTypingDone(true)}
              />
            </p>
          </div>

          {typingDone && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex items-center gap-3 flex-wrap"
            >
              <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white/[0.03] border border-border">
                <Shield size={12} className="text-primary" />
                <span className="text-[11px] font-semibold text-primary">
                  Trust Score: {trustScore}%
                </span>
              </div>
              <div className={clsx(
                "flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border",
                confidence >= 70
                  ? "bg-success/5 border-success/20 text-success"
                  : "bg-warning/5 border-warning/20 text-warning"
              )}>
                {confidence >= 70 ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
                <span className="text-[11px] font-semibold">
                  {confidence}% confidence
                </span>
              </div>
            </motion.div>
          )}
        </div>

        <AnimatePresence>
          {expanded && typingDone && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="overflow-hidden"
            >
              <div className="pt-3 border-t border-border space-y-1.5">
                {insights.map((insight, index) => {
                  const style = insightStyles[insight.type];
                  const Icon = insightIcons[insight.type];
                  return (
                    <motion.div
                      key={index}
                      initial={{ opacity: 0, x: -8 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: index * 0.05 }}
                      className={clsx(
                        "flex items-start gap-2.5 px-3 py-2 rounded-lg border",
                        style.bg, style.border,
                      )}
                    >
                      <Icon size={14} className={`mt-0.5 shrink-0 ${style.icon}`} />
                      <span className="text-xs text-foreground/80 leading-relaxed">
                        {insight.message}
                      </span>
                    </motion.div>
                  );
                })}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}
