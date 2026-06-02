"use client";

import { motion } from "framer-motion";
import { Sliders, RotateCcw, Target, TrendingUp, Calendar, DollarSign, Gauge } from "lucide-react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import type { GoalSimulation } from "@/types/goals";

interface SimParams {
  monthlySIP: number;
  riskProfile: string;
  expectedReturns: number;
  duration: number;
  allocationStrategy?: string;
}

export function GoalSimulator({
  params,
  result,
  onUpdate,
  goalTarget,
}: {
  params: SimParams;
  result: GoalSimulation;
  onUpdate: (key: keyof SimParams, value: number | string) => void;
  goalTarget: number;
}) {
  const sliderClass = "w-full h-1.5 bg-border rounded-full appearance-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-primary [&::-webkit-slider-thumb]:shadow-[0_0_10px_rgba(0,229,255,0.5)] [&::-webkit-slider-thumb]:cursor-pointer";

  return (
    <Card glow>
      <CardHeader>
        <CardTitle>
          <span className="flex items-center gap-2">
            <Sliders size={16} className="text-primary" />
            Goal Simulation Engine
          </span>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="space-y-5">
            <div>
              <div className="flex justify-between text-xs mb-2">
                <span className="text-muted-foreground">Monthly SIP</span>
                <span className="font-mono text-foreground font-bold">₹{params.monthlySIP.toLocaleString("en-IN")}</span>
              </div>
              <input type="range" min={1000} max={100000} step={500} value={params.monthlySIP} onChange={e => onUpdate("monthlySIP", Number(e.target.value))} className={sliderClass} />
              <div className="flex justify-between text-[10px] text-muted mt-1">
                <span>₹1K</span>
                <span>₹1L</span>
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs mb-2">
                <span className="text-muted-foreground">Risk Profile</span>
                <span className="font-mono text-foreground font-bold uppercase">{params.riskProfile}</span>
              </div>
              <div className="flex gap-2">
                {["low", "medium", "high"].map(r => (
                  <button
                    key={r}
                    onClick={() => onUpdate("riskProfile", r)}
                    className={`flex-1 py-2 text-xs font-mono rounded-lg border transition-all duration-200 ${
                      params.riskProfile === r
                        ? "bg-primary/10 border-primary/30 text-primary"
                        : "bg-white/[0.02] border-border/60 text-muted-foreground hover:border-border/40"
                    }`}
                  >
                    {r.toUpperCase()}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs mb-2">
                <span className="text-muted-foreground">Expected Returns (%)</span>
                <span className="font-mono text-foreground font-bold">{params.expectedReturns}%</span>
              </div>
              <input type="range" min={4} max={20} step={0.5} value={params.expectedReturns} onChange={e => onUpdate("expectedReturns", Number(e.target.value))} className={sliderClass} />
              <div className="flex justify-between text-[10px] text-muted mt-1">
                <span>4%</span>
                <span>20%</span>
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs mb-2">
                <span className="text-muted-foreground">Duration (Years)</span>
                <span className="font-mono text-foreground font-bold">{params.duration} yrs</span>
              </div>
              <input type="range" min={1} max={40} step={1} value={params.duration} onChange={e => onUpdate("duration", Number(e.target.value))} className={sliderClass} />
              <div className="flex justify-between text-[10px] text-muted mt-1">
                <span>1 yr</span>
                <span>40 yrs</span>
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <div className="rounded-xl border border-border/60 bg-white/[0.02] p-4">
              <h4 className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground mb-3 flex items-center gap-1.5">
                <Gauge size={12} className="text-primary" />
                Simulation Results
              </h4>
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <Target size={12} /> Success Probability
                  </span>
                  <span className={`font-mono font-bold text-sm ${result.successProbability >= 70 ? "text-success" : result.successProbability >= 40 ? "text-warning" : "text-danger"}`}>
                    {result.successProbability}%
                  </span>
                </div>
                <div className="h-1.5 bg-border rounded-full overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${result.successProbability}%` }}
                    transition={{ duration: 0.5 }}
                    className="h-full rounded-full"
                    style={{ background: `linear-gradient(90deg, ${result.successProbability >= 70 ? "var(--success)" : result.successProbability >= 40 ? "var(--warning)" : "var(--danger)"}, ${result.successProbability >= 70 ? "var(--success)" : result.successProbability >= 40 ? "var(--warning)" : "var(--danger)"}88)` }}
                  />
                </div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <Calendar size={12} /> Completion Year
                  </span>
                  <span className="font-mono font-bold text-foreground">{result.completionYear}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <DollarSign size={12} /> Future Corpus
                  </span>
                  <span className="font-mono font-bold text-foreground">₹{(result.futureCorpus / 100000).toFixed(1)}L</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <TrendingUp size={12} /> Projected Returns
                  </span>
                  <span className="font-mono font-bold text-success">{result.projectedReturns}%</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <TrendingUp size={12} className="text-danger" /> Inflation Impact
                  </span>
                  <span className="font-mono font-bold text-danger">+₹{(result.inflationImpact / 100000).toFixed(1)}L</span>
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-border/40 bg-white/[0.01] p-3">
              <div className="flex items-center justify-between">
                <span className="text-[10px] text-muted-foreground font-mono">Goal Target</span>
                <span className="text-xs font-mono text-foreground">₹{(goalTarget / 100000).toFixed(1)}L</span>
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
