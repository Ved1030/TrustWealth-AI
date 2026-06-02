"use client";

import { motion } from "framer-motion";
import { Shield, TrendingUp, TrendingDown } from "lucide-react";
import { clsx } from "clsx";
import { Card, CardContent } from "@/components/ui/Card";
import { ProgressRing } from "@/components/ui/ProgressRing";

interface TrustScoreCardProps {
  score: number;
  change?: number;
  factors?: { label: string; value: number }[];
  loading?: boolean;
}

function getScoreColor(score: number): string {
  if (score >= 70) return "var(--success)";
  if (score >= 40) return "var(--warning)";
  return "var(--danger)";
}

function getScoreLabel(score: number): string {
  if (score >= 80) return "Excellent";
  if (score >= 70) return "Good";
  if (score >= 50) return "Fair";
  if (score >= 30) return "Poor";
  return "Critical";
}

export function TrustScoreCard({ score, change, factors, loading }: TrustScoreCardProps) {
  const color = getScoreColor(score);

  if (loading) {
    return (
      <Card>
        <CardContent>
          <div className="animate-pulse flex items-center gap-4 p-2">
            <div className="w-20 h-20 bg-border rounded-full" />
            <div className="space-y-2">
              <div className="h-4 w-24 bg-border rounded" />
              <div className="h-6 w-16 bg-border rounded" />
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardContent>
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="flex flex-col items-center text-center"
        >
          <div className="relative mb-4">
            <ProgressRing
              value={score}
              size={100}
              strokeWidth={8}
              color={color}
            />
          </div>

          <h3 className="text-lg font-bold text-foreground mb-1">
            {getScoreLabel(score)}
          </h3>

          {change !== undefined && (
            <div className={clsx(
              "flex items-center gap-1 text-xs font-semibold mb-3",
              change >= 0 ? "text-success" : "text-danger"
            )}>
              {change >= 0 ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
              <span>{Math.abs(change)}% vs last month</span>
            </div>
          )}

          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary/5 border border-primary/10">
            <Shield size={14} className="text-primary" />
            <span className="text-xs font-semibold text-primary">
              Trust Score: {score}%
            </span>
          </div>

          {factors && factors.length > 0 && (
            <div className="w-full mt-4 space-y-2">
              {factors.map((factor, i) => (
                <div key={`${factor.label}-${i}`} className="flex items-center justify-between">
                  <span className="text-xs text-muted-foreground">{factor.label}</span>
                  <div className="flex items-center gap-2">
                    <div className="w-16 h-1.5 bg-border/50 rounded-full overflow-hidden">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${factor.value}%` }}
                        transition={{ duration: 0.8 }}
                        className="h-full rounded-full"
                        style={{ backgroundColor: getScoreColor(factor.value) }}
                      />
                    </div>
                    <span className="text-[10px] font-mono text-muted-foreground">{factor.value}%</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </motion.div>
      </CardContent>
    </Card>
  );
}
