"use client";

import { motion } from "framer-motion";
import { TrendingUp, PieChart as PieChartIcon, DollarSign } from "lucide-react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/Card";
import type { PortfolioGoalMapping } from "@/types/goals";

export function PortfolioGoalMappingView({ mappings }: { mappings: PortfolioGoalMapping[] }) {
  if (!mappings?.length) return null;

  return (
    <Card glow>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <PieChartIcon size={16} className="text-primary" />
          Portfolio-to-Goal Mapping
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {mappings.map((mapping, i) => (
            <motion.div
              key={mapping.goalId}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.1 }}
              className="rounded-xl border border-border/60 bg-white/[0.02] p-4"
            >
              <div className="flex items-center justify-between mb-3">
                <h4 className="text-sm font-bold text-foreground">{mapping.goalName}</h4>
                <span className="font-mono text-xs font-bold" style={{ color: mapping.fundedPercentage >= 70 ? "var(--success)" : mapping.fundedPercentage >= 40 ? "var(--warning)" : "var(--danger)" }}>
                  {mapping.fundedPercentage}% Funded
                </span>
              </div>

              <div className="h-2 bg-border rounded-full overflow-hidden mb-3">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${mapping.fundedPercentage}%` }}
                  transition={{ duration: 1, ease: "easeOut" }}
                  className="h-full rounded-full bg-gradient-to-r from-primary to-success"
                />
              </div>

              <div className="flex items-center justify-between text-xs text-muted-foreground mb-2">
                <span className="flex items-center gap-1">
                  <DollarSign size={11} /> Total Contribution
                </span>
                <span className="font-mono text-foreground">₹{(mapping.totalContribution / 100000).toFixed(1)}L</span>
              </div>

              {mapping.mappedAssets.length > 0 && (
                <div className="border-t border-border/40 pt-2 mt-2">
                  <p className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground mb-2">Mapped Assets</p>
                  <div className="space-y-1.5">
                    {mapping.mappedAssets.map((asset, i2) => (
                      <div key={`${asset.symbol}-${i2}`} className="flex items-center justify-between text-[11px]">
                        <span className="flex items-center gap-1.5">
                          <TrendingUp size={10} className="text-primary" />
                          <span className="font-mono text-foreground">{asset.symbol}</span>
                        </span>
                        <span className="text-muted-foreground font-mono">
                          {asset.quantity} shares · ₹{(asset.value / 1000).toFixed(0)}K
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </motion.div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
