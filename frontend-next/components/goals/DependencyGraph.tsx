"use client";

import { motion } from "framer-motion";
import { clsx } from "clsx";
import { ArrowDown, Target, TrendingUp, Zap } from "lucide-react";
import type { GoalDependency, GoalOptimizerAllocation } from "@/types/goals-enhanced";
import type { Goal } from "@/types/goals";

interface Props {
  goals: Goal[];
  dependencies: GoalDependency[];
  allocations?: GoalOptimizerAllocation[];
}

function formatCurrency(n: number): string {
  return "₹" + n.toLocaleString("en-IN", { maximumFractionDigits: 0 });
}

function getProbColor(p: number): string {
  return p >= 70 ? "text-success" : p >= 40 ? "text-warning" : "text-danger";
}

function getProbBg(p: number): string {
  return p >= 70 ? "border-success/20 bg-success/5" : p >= 40 ? "border-warning/20 bg-warning/5" : "border-danger/20 bg-danger/5";
}

export function DependencyGraph({ goals, dependencies, allocations }: Props) {
  const allocMap = new Map<string, GoalOptimizerAllocation>();
  (allocations ?? []).forEach(a => allocMap.set(a.goal_id, a));

  if (dependencies.length === 0) {
    const nodes = goals.map(g => ({
      id: g.id,
      name: g.name,
      target: g.target_amount,
      prob: 0,
      category: g.category,
      alloc: allocMap.get(g.id),
    })).sort((a, b) => (b.alloc?.priority_rank ?? 99) - (a.alloc?.priority_rank ?? 99));

    if (nodes.length === 0) {
      return (
        <div className="text-center py-8">
          <Target size={24} className="text-muted-foreground mx-auto mb-2 opacity-40" />
          <p className="text-xs text-muted-foreground">No goals or dependencies configured. Add goals to see your financial roadmap.</p>
        </div>
      );
    }

    return (
      <div className="space-y-2">
        {nodes.map((node, i) => (
          <motion.div
            key={node.id}
            initial={{ opacity: 0, x: -8 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: i * 0.08 }}
            className="flex items-start gap-3"
          >
            <div className="flex flex-col items-center gap-1">
              <div className="w-3 h-3 rounded-full bg-primary/50 border-2 border-primary" />
              {i < nodes.length - 1 && <div className="w-0.5 h-6 bg-border" />}
            </div>
            <div className="flex-1 bg-white/[0.02] border border-border rounded-xl p-3 hover:bg-white/[0.04] transition-colors">
              <div className="flex items-center justify-between">
                <p className="text-sm font-semibold text-foreground">{node.name}</p>
                <span className="text-[10px] text-muted-foreground font-mono">{node.category.replace("_", " ")}</span>
              </div>
              <p className="text-[11px] text-muted-foreground mt-0.5">Target: {formatCurrency(node.target)}</p>
              {node.alloc && (
                <div className="flex items-center gap-2 mt-1.5">
                  <span className="text-[9px] text-success font-semibold flex items-center gap-0.5">
                    <Zap size={9} /> Priority {node.alloc.priority_rank}
                  </span>
                  <span className="text-[9px] text-muted-foreground">
                    SIP: {formatCurrency(node.alloc.recommended_sip)}/mo
                  </span>
                </div>
              )}
            </div>
          </motion.div>
        ))}
      </div>
    );
  }

  const goalMap = new Map(goals.map(g => [g.id, g]));
  const depMap = new Map<string, GoalDependency[]>();
  const rootGoals = new Set(goals.map(g => g.id));

  for (const dep of dependencies) {
    rootGoals.delete(dep.goal_id);
    const existing = depMap.get(dep.depends_on_goal_id) || [];
    existing.push(dep);
    depMap.set(dep.depends_on_goal_id, existing);
  }

  const renderTree = (goalId: string, depth = 0): React.ReactNode => {
    const goal = goalMap.get(goalId);
    if (!goal) return null;

    const children = depMap.get(goalId) || [];
    const alloc = allocMap.get(goalId);

    return (
      <div key={goalId} style={{ marginLeft: depth * 24 }} className="space-y-2">
        <motion.div
          initial={{ opacity: 0, x: -8 }}
          animate={{ opacity: 1, x: 0 }}
          className={clsx("p-3 rounded-xl border", getProbBg(0), "hover:bg-white/[0.04] transition-colors")}
        >
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-foreground">{goal.name}</p>
            <span className="text-[10px] text-muted-foreground font-mono">{formatCurrency(goal.target_amount)}</span>
          </div>
          <div className="flex items-center gap-2 mt-1">
            <p className="text-[10px] text-muted-foreground">{goal.category.replace("_", " ")} · {formatCurrency(goal.monthly_contribution)}/mo</p>
            {alloc && (
              <span className="text-[9px] text-success font-semibold ml-auto">
                +{Math.round(alloc.success_probability ?? 0)}% impact
              </span>
            )}
          </div>
        </motion.div>
        {children.length > 0 && (
          <div className="flex items-center justify-center py-1">
            <div className="flex flex-col items-center">
              <ArrowDown size={12} className="text-muted-foreground" />
              {children.map(c => {
                const s = dependencies.find(d => d.goal_id === c.goal_id);
                return (
                  <span key={c.goal_id} className="text-[8px] text-muted-foreground font-mono">
                    strength: {(s?.strength ?? 0).toFixed(1)}
                  </span>
                );
              })}
            </div>
          </div>
        )}
        {children.map(child => renderTree(child.goal_id, depth + 1))}
      </div>
    );
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-4 mb-3 text-[9px] text-muted-foreground">
        <span className="flex items-center gap-1"><TrendingUp size={10} /> Top → Foundation</span>
        <span className="flex items-center gap-1"><Zap size={10} /> Impact score from optimizer</span>
      </div>
      {Array.from(rootGoals).map(goalId => renderTree(goalId))}
    </div>
  );
}
