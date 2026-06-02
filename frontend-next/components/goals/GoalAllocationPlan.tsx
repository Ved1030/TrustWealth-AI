"use client";

import { motion } from "framer-motion";
import { PieChart, Pie, Cell, ResponsiveContainer } from "recharts";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { TrendingUp, Gauge, Activity } from "lucide-react";
import type { AllocPlan } from "@/types/goals";

const COLORS = ["#00E5FF", "#818CF8", "#FFC857", "#00FF9C"];

export function GoalAllocationPlan({ plan, goalName }: { plan: AllocPlan; goalName: string }) {
  const data = [
    { name: "Equity", value: plan.equity },
    { name: "Debt", value: plan.debt },
    { name: "Gold", value: plan.gold },
    { name: "Liquid", value: plan.liquid },
  ].filter(d => d.value > 0);

  const riskColor = plan.riskLevel === "Low" ? "var(--success)" : plan.riskLevel === "Medium" ? "var(--warning)" : "var(--danger)";

  return (
    <Card glow>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <span>AI Allocation — {goalName}</span>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="h-[220px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={data}
                  cx="50%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={85}
                  paddingAngle={3}
                  dataKey="value"
                  animationBegin={0}
                  animationDuration={1200}
                >
                  {data.map((entry, i) => (
                    <Cell key={`${entry.name}-${i}`} fill={COLORS[i % COLORS.length]} stroke="transparent" />
                  ))}
                </Pie>
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="space-y-3">
            <div className="space-y-2">
              {data.map((d, i) => (
                <motion.div
                  key={`${d.name}-${i}`}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.1 }}
                  className="flex items-center justify-between"
                >
                  <span className="flex items-center gap-2 text-xs text-muted-foreground">
                    <span className="w-2 h-2 rounded-full" style={{ backgroundColor: COLORS[i % COLORS.length] }} />
                    {d.name}
                  </span>
                  <span className="text-xs font-mono font-bold text-foreground">{d.value}%</span>
                </motion.div>
              ))}
            </div>

            <div className="border-t border-border/50 pt-3 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-1.5 text-muted-foreground">
                  <TrendingUp size={11} /> Expected CAGR
                </span>
                <span className="font-mono font-bold text-success">{plan.expectedCAGR}%</span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-1.5 text-muted-foreground">
                  <Gauge size={11} /> Risk Level
                </span>
                <Badge variant={plan.riskLevel === "Low" ? "success" : plan.riskLevel === "Medium" ? "warning" : "danger"} className="text-[10px] py-0.5">
                  {plan.riskLevel}
                </Badge>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-1.5 text-muted-foreground">
                  <Activity size={11} /> Volatility
                </span>
                <span className="font-mono font-bold text-foreground">{plan.volatilityEstimate}%</span>
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
