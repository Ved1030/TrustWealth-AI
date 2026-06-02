"use client";

import { motion, AnimatePresence } from "framer-motion";
import { Shield, AlertTriangle, DollarSign, Calendar } from "lucide-react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import type { StressTestResult } from "@/types/goals";

interface ScenarioDef {
  id: string;
  name: string;
  description: string;
}

export function GoalStressTesting({
  scenarios,
  activeScenario,
  results,
  loading,
  onRunScenario,
  onRunAll,
}: {
  scenarios: ScenarioDef[];
  activeScenario: string;
  results: Map<string, StressTestResult>;
  loading: boolean;
  onRunScenario: (id: string) => void;
  onRunAll: () => void;
}) {
  const activeResult = results.get(activeScenario);

  return (
    <Card glow>
      <CardHeader>
        <div className="flex items-center gap-2">
          <Shield size={16} className="text-primary" />
          <CardTitle>AI Stress Testing</CardTitle>
        </div>
        <button
          onClick={onRunAll}
          className="text-[10px] font-mono text-primary hover:text-primary/80 transition-colors"
        >
          Run All Scenarios
        </button>
      </CardHeader>
      <CardContent>
        <div className="flex flex-wrap gap-2 mb-4">
          {scenarios.map(s => (
            <button
              key={s.id}
              onClick={() => onRunScenario(s.id)}
              className={`px-3 py-1.5 text-[10px] font-mono rounded-lg border transition-all duration-200 ${
                activeScenario === s.id
                  ? "bg-primary/10 border-primary/30 text-primary"
                  : "bg-white/[0.02] border-border/60 text-muted-foreground hover:border-border/40"
              }`}
            >
              {s.name}
            </button>
          ))}
        </div>

        <AnimatePresence mode="wait">
          {activeResult && (
            <motion.div
              key={activeScenario}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="rounded-xl border border-border/60 bg-white/[0.02] p-4"
            >
              <div className="flex items-start justify-between mb-4">
                <div>
                  <h4 className="text-sm font-bold text-foreground mb-1">
                    {activeResult.scenario}
                  </h4>
                  <p className="text-[11px] text-muted-foreground">
                    {scenarios.find(s => s.name === activeResult.scenario)?.description}
                  </p>
                </div>
                <Badge
                  variant={activeResult.survivalProbability >= 70 ? "success" : activeResult.survivalProbability >= 40 ? "warning" : "danger"}
                  className="text-[10px]"
                >
                  {activeResult.survivalProbability >= 70 ? "RESILIENT" : activeResult.survivalProbability >= 40 ? "AT RISK" : "CRITICAL"}
                </Badge>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div className="text-center">
                  <p className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground mb-1">Survival</p>
                  <p className={`text-xl font-bold font-mono ${activeResult.survivalProbability >= 70 ? "text-success" : activeResult.survivalProbability >= 40 ? "text-warning" : "text-danger"}`}>
                    {activeResult.survivalProbability}%
                  </p>
                </div>
                <div className="text-center">
                  <p className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground mb-1">Delay Impact</p>
                  <p className="text-xs font-bold text-foreground font-mono">{activeResult.delayImpact}</p>
                </div>
                <div className="text-center">
                  <p className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground mb-1">Recovery SIP</p>
                  <p className="text-xl font-bold text-warning font-mono">₹{(activeResult.requiredRecoverySIP / 1000).toFixed(0)}K</p>
                </div>
              </div>

              <div className="mt-4 h-2 bg-border rounded-full overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${activeResult.survivalProbability}%` }}
                  transition={{ duration: 0.8, ease: "easeOut" }}
                  className="h-full rounded-full"
                  style={{ background: `linear-gradient(90deg, ${activeResult.survivalProbability >= 70 ? "var(--success)" : activeResult.survivalProbability >= 40 ? "var(--warning)" : "var(--danger)"}, ${activeResult.survivalProbability >= 70 ? "var(--success)" : activeResult.survivalProbability >= 40 ? "var(--warning)" : "var(--danger)"}88)` }}
                />
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </CardContent>
    </Card>
  );
}
