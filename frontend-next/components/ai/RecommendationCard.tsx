"use client";

import { motion } from "framer-motion";
import { TrendingUp, TrendingDown, Minus, Brain } from "lucide-react";
import { clsx } from "clsx";
import { Card, CardContent } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";

interface RecommendationCardProps {
  symbol: string;
  recommendation: "BUY" | "SELL" | "HOLD";
  confidence: number;
  reason?: string;
  loading?: boolean;
}

const recommendationConfig = {
  BUY: {
    icon: TrendingUp,
    variant: "success" as const,
    label: "Strong Buy Signal",
    gradient: "from-success/10 to-transparent",
  },
  SELL: {
    icon: TrendingDown,
    variant: "danger" as const,
    label: "Sell Signal Active",
    gradient: "from-danger/10 to-transparent",
  },
  HOLD: {
    icon: Minus,
    variant: "warning" as const,
    label: "Hold Position",
    gradient: "from-warning/10 to-transparent",
  },
};

export function RecommendationCard({
  symbol,
  recommendation,
  confidence,
  reason,
  loading,
}: RecommendationCardProps) {
  if (loading) {
    return (
      <Card>
        <CardContent>
          <div className="animate-pulse space-y-3 p-2">
            <div className="h-4 w-24 bg-border rounded" />
            <div className="h-8 w-20 bg-border rounded" />
            <div className="h-3 w-full bg-border rounded" />
          </div>
        </CardContent>
      </Card>
    );
  }

  const config = recommendationConfig[recommendation];
  const Icon = config.icon;

  return (
    <Card>
      <CardContent>
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className={clsx(
            "relative overflow-hidden rounded-xl p-4 border",
            "bg-gradient-to-br",
            config.gradient
          )}
          style={{ borderColor: `var(--${recommendation === "BUY" ? "success" : recommendation === "SELL" ? "danger" : "warning"})20` }}
        >
          <div className="flex items-start justify-between mb-3">
            <div className="flex items-center gap-2">
              <Brain size={16} className="text-primary" />
              <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                {symbol}
              </span>
            </div>
            <Badge variant={config.variant}>{recommendation}</Badge>
          </div>
          <div className="flex items-center gap-3 mb-2">
            <Icon
              size={24}
              className={clsx(
                recommendation === "BUY" && "text-success",
                recommendation === "SELL" && "text-danger",
                recommendation === "HOLD" && "text-warning"
              )}
            />
            <div>
              <p className="text-sm font-bold text-foreground">{config.label}</p>
              <p className="text-xs text-muted-foreground">
                {confidence}% confidence
              </p>
            </div>
          </div>
          {reason && (
            <p className="text-xs text-muted-foreground leading-relaxed mt-2 pt-2 border-t border-border/50">
              {reason}
            </p>
          )}
          <div className="mt-3">
            <div className="h-1.5 bg-border/50 rounded-full overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${confidence}%` }}
                transition={{ duration: 1, ease: "easeOut" }}
                className={clsx(
                  "h-full rounded-full",
                  recommendation === "BUY" && "bg-success",
                  recommendation === "SELL" && "bg-danger",
                  recommendation === "HOLD" && "bg-warning"
                )}
              />
            </div>
          </div>
        </motion.div>
      </CardContent>
    </Card>
  );
}
