"use client";

import { motion } from "framer-motion";
import { Target, Calendar, TrendingUp, AlertTriangle, ShieldCheck, DollarSign, BarChart3 } from "lucide-react";
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import type { Goal, GoalForecast } from "@/types/goals";

const healthColors = { strong: "var(--success)", moderate: "var(--warning)", weak: "var(--danger)" };
const riskColors = { low: "var(--success)", medium: "var(--warning)", high: "var(--danger)" };

export function GoalCard({ goal, forecast, onSelect }: { goal: Goal; forecast: GoalForecast; onSelect?: () => void }) {
  const progress = Math.round((goal.current / goal.target) * 100);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -3, transition: { duration: 0.2 } }}
      onClick={onSelect}
    >
      <Card className="h-full cursor-pointer" glow>
        <CardHeader>
          <div className="flex items-center gap-2 flex-wrap">
            <Badge variant={goal.type === "retirement" ? "info" : goal.type === "emergency" ? "warning" : goal.type === "education" ? "primary" : "default"}>
              {goal.type}
            </Badge>
            <div className="flex items-center gap-1 text-[10px] text-muted-foreground font-mono ml-auto">
              <BarChart3 size={11} />
              <span style={{ color: riskColors[goal.riskProfile] }}>{goal.riskProfile.toUpperCase()} RISK</span>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <CardTitle className="mb-4">{goal.name}</CardTitle>

          <div className="grid grid-cols-2 gap-3 mb-4">
            <div>
              <p className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground mb-1">Target</p>
              <p className="text-lg font-bold text-foreground font-mono">₹{(goal.target / 100000).toFixed(1)}L</p>
            </div>
            <div className="text-right">
              <p className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground mb-1">Saved</p>
              <p className="text-lg font-bold text-success font-mono">₹{(goal.current / 100000).toFixed(1)}L</p>
            </div>
          </div>

          <div className="mb-4">
            <div className="flex justify-between text-xs text-muted-foreground mb-1.5">
              <span>Progress</span>
              <span className="font-semibold text-foreground">{progress}%</span>
            </div>
            <div className="h-2 bg-border rounded-full overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${progress}%` }}
                transition={{ duration: 1.2, ease: "easeOut" }}
                className="h-full rounded-full bg-gradient-to-r from-primary to-success"
              />
            </div>
          </div>

          <div className="space-y-2.5 border-t border-border/50 pt-3">
            <div className="flex items-center justify-between text-xs">
              <span className="flex items-center gap-1.5 text-muted-foreground">
                <Calendar size={11} /> Completion
              </span>
              <span className="font-semibold text-foreground font-mono">{forecast.completionDate}</span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="flex items-center gap-1.5 text-muted-foreground">
                <ShieldCheck size={11} /> AI Confidence
              </span>
              <span className="font-semibold font-mono" style={{ color: healthColors[forecast.health] }}>{forecast.confidence}%</span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="flex items-center gap-1.5 text-muted-foreground">
                <DollarSign size={11} /> Inflation Adj.
              </span>
              <span className="font-semibold text-foreground font-mono">₹{(forecast.inflationAdjustedTarget / 100000).toFixed(1)}L</span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="flex items-center gap-1.5 text-muted-foreground">
                <TrendingUp size={11} /> SIP Required
              </span>
              <span className="font-semibold text-foreground font-mono">₹{(forecast.monthlySIPRequired / 1000).toFixed(0)}K/mo</span>
            </div>
          </div>
        </CardContent>
        {forecast.recommendation && (
          <CardFooter>
            <div className="flex items-start gap-2 w-full">
              <AlertTriangle size={12} className="text-warning mt-0.5 shrink-0" />
              <p className="text-[10px] text-muted-foreground leading-relaxed">{forecast.recommendation}</p>
            </div>
          </CardFooter>
        )}
      </Card>
    </motion.div>
  );
}
