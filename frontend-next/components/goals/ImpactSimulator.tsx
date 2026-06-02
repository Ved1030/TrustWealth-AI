"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { clsx } from "clsx";
import { Sliders, Clock, TrendingUp, Zap } from "lucide-react";
import type { GoalSimulation } from "@/types/goals-enhanced";

interface Props {
  simulations: GoalSimulation[];
  currentProbability: number;
}

function formatCurrency(n: number): string {
  return "₹" + n.toLocaleString("en-IN", { maximumFractionDigits: 0 });
}

function getProbColor(p: number): string {
  return p >= 70 ? "text-success" : p >= 40 ? "text-warning" : "text-danger";
}

function getProbBg(p: number): string {
  return p >= 70 ? "bg-success/10 border-success/20" : p >= 40 ? "bg-warning/10 border-warning/20" : "bg-danger/10 border-danger/20";
}

export function ImpactSimulator({ simulations, currentProbability }: Props) {
  const [selectedSim, setSelectedSim] = useState<string | null>(null);

  if (simulations.length === 0) {
    return (
      <div className="text-center py-8">
        <Sliders size={24} className="text-muted-foreground mx-auto mb-2 opacity-40" />
        <p className="text-xs text-muted-foreground">No simulation data available. Run scenarios in the AI Goal Coach to see impact projections.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1">
        <Zap size={12} className="text-primary" />
        <span>Click a scenario to see detailed impact</span>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {simulations.map((sim, i) => {
          const isSelected = selectedSim === sim.id;
          const probImproved = sim.simulated_probability > sim.original_probability;
          const Icon = ["monthly_contribution", "sip_increase"].includes(sim.simulation_type) ? TrendingUp :
            ["goal_delay", "target_date"].includes(sim.simulation_type) ? Clock : Sliders;

          return (
            <motion.button
              key={sim.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.06 }}
              onClick={() => setSelectedSim(isSelected ? null : sim.id)}
              className={clsx(
                "p-4 rounded-xl border text-left transition-all",
                isSelected
                  ? "border-primary/40 bg-primary/5 shadow-[0_0_20px_rgba(0,229,255,0.05)]"
                  : "border-border bg-white/[0.02] hover:border-border/80 hover:bg-white/[0.04]"
              )}
            >
              <div className="flex items-center gap-2 mb-3">
                <div className={clsx(
                  "w-8 h-8 rounded-lg flex items-center justify-center border",
                  isSelected ? "bg-primary/10 border-primary/20" : "bg-white/[0.03] border-border"
                )}>
                  <Icon size={14} className={isSelected ? "text-primary" : "text-muted-foreground"} />
                </div>
                <div className="text-xs font-semibold text-foreground">
                  {["monthly_contribution", "sip_increase"].includes(sim.simulation_type) && `SIP ${sim.parameter_value > 0 ? "+" : ""}${formatCurrency(sim.parameter_value)}/mo`}
                  {sim.simulation_type === "target_date" && `Extend timeline ${sim.parameter_value} year${sim.parameter_value !== 1 ? "s" : ""}`}
                  {sim.simulation_type === "risk_profile" && sim.parameter_name}
                  {sim.simulation_type === "goal_delay" && `Delay ${sim.parameter_value} year${sim.parameter_value !== 1 ? "s" : ""}`}
                  {sim.simulation_type === "allocation_change" && sim.parameter_name.replace(/_/g, " ")}
                  {sim.simulation_type === "return_adjustment" && `${sim.parameter_value}% Return`}
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">Current</span>
                  <span className={clsx("font-mono font-bold", getProbColor(sim.original_probability))}>
                    {Math.round(sim.original_probability)}%
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">Projected</span>
                  <span className={clsx("font-mono font-bold", getProbColor(sim.simulated_probability))}>
                    {Math.round(sim.simulated_probability)}%
                  </span>
                </div>
                <div className={clsx(
                  "flex items-center justify-between text-xs pt-1.5 border-t border-border/50",
                  probImproved ? "text-success" : "text-danger"
                )}>
                  <span className="font-semibold">Impact</span>
                  <span className="font-bold font-mono">
                    {probImproved ? "+" : ""}{Math.round(sim.probability_delta)}%
                  </span>
                </div>
              </div>

              {isSelected && sim.description && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  className="mt-3 pt-3 border-t border-border/50"
                >
                  <p className="text-[10px] text-muted-foreground leading-relaxed">{sim.description}</p>
                  {sim.projected_corpus > 0 && (
                    <p className="text-[10px] text-foreground font-semibold mt-1.5">
                      Projected Corpus: {formatCurrency(sim.projected_corpus)}
                    </p>
                  )}
                </motion.div>
              )}
            </motion.button>
          );
        })}
      </div>
    </div>
  );
}
