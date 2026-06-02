"use client";

import { motion } from "framer-motion";
import { Brain, TrendingUp, Wallet, Percent, PiggyBank, Clock } from "lucide-react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/Card";
import type { FinancialFreedomScore } from "@/types/goals";

interface FIParams {
  monthlyExpenses: number;
  currentSavings: number;
  monthlyIncome: number;
  withdrawalRate: number;
}

export function FinancialFreedomTracker({
  score,
  params,
  onUpdate,
}: {
  score: FinancialFreedomScore;
  params: FIParams;
  onUpdate: (key: keyof FIParams, value: number) => void;
}) {
  return (
    <Card glow>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Brain size={16} className="text-primary" />
          Financial Freedom Tracker
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="space-y-4">
            <div className="rounded-xl border border-success/20 bg-success/[0.03] p-5 text-center">
              <p className="text-[10px] font-mono uppercase tracking-widest text-muted-foreground mb-1">Estimated Freedom Age</p>
              <motion.p
                initial={{ scale: 0.8 }}
                animate={{ scale: 1 }}
                className="text-4xl font-bold text-success font-mono"
              >
                {score.freedomAge}
              </motion.p>
              <p className="text-[11px] text-muted-foreground mt-1">Years until financial independence</p>
            </div>

            <div className="space-y-3">
              <div>
                <div className="flex justify-between text-xs mb-1.5">
                  <span className="text-muted-foreground">FI Progress</span>
                  <span className="font-mono font-bold text-foreground">{score.fiProgress}%</span>
                </div>
                <div className="h-2 bg-border rounded-full overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${score.fiProgress}%` }}
                    transition={{ duration: 1, ease: "easeOut" }}
                    className="h-full rounded-full bg-gradient-to-r from-primary to-success"
                  />
                </div>
              </div>
              <div>
                <div className="flex justify-between text-xs mb-1.5">
                  <span className="text-muted-foreground">Retirement Readiness</span>
                  <span className="font-mono font-bold text-foreground">{score.retirementReadiness}%</span>
                </div>
                <div className="h-2 bg-border rounded-full overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${score.retirementReadiness}%` }}
                    transition={{ duration: 1, ease: "easeOut", delay: 0.2 }}
                    className="h-full rounded-full bg-gradient-to-r from-purple to-pink"
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-border/60 bg-white/[0.02] p-3">
                <span className="flex items-center gap-1.5 text-[10px] text-muted-foreground mb-1">
                  <Wallet size={11} /> Passive Income
                </span>
                <p className="text-sm font-bold text-success font-mono">₹{(score.passiveIncome / 1000).toFixed(0)}K/yr</p>
              </div>
              <div className="rounded-xl border border-border/60 bg-white/[0.02] p-3">
                <span className="flex items-center gap-1.5 text-[10px] text-muted-foreground mb-1">
                  <TrendingUp size={11} /> Annual Expenses
                </span>
                <p className="text-sm font-bold text-danger font-mono">₹{(score.annualExpenses / 1000).toFixed(0)}K/yr</p>
              </div>
              <div className="rounded-xl border border-border/60 bg-white/[0.02] p-3">
                <span className="flex items-center gap-1.5 text-[10px] text-muted-foreground mb-1">
                  <Percent size={11} /> Savings Rate
                </span>
                <p className="text-sm font-bold text-primary font-mono">{score.savingsRate}%</p>
              </div>
              <div className="rounded-xl border border-border/60 bg-white/[0.02] p-3">
                <span className="flex items-center gap-1.5 text-[10px] text-muted-foreground mb-1">
                  <PiggyBank size={11} /> Monthly Save
                </span>
                <p className="text-sm font-bold text-foreground font-mono">₹{((params.monthlyIncome - params.monthlyExpenses) / 1000).toFixed(0)}K</p>
              </div>
            </div>

            <div className="space-y-3 border-t border-border/50 pt-3">
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-muted-foreground">Monthly Expenses</span>
                  <span className="font-mono text-foreground">₹{params.monthlyExpenses.toLocaleString("en-IN")}</span>
                </div>
                <input type="range" min={10000} max={500000} step={5000} value={params.monthlyExpenses} onChange={e => onUpdate("monthlyExpenses", Number(e.target.value))} className="w-full h-1.5 bg-border rounded-full appearance-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3.5 [&::-webkit-slider-thumb]:h-3.5 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-primary [&::-webkit-slider-thumb]:shadow-[0_0_10px_rgba(0,229,255,0.5)]" />
              </div>
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-muted-foreground">Monthly Income</span>
                  <span className="font-mono text-foreground">₹{params.monthlyIncome.toLocaleString("en-IN")}</span>
                </div>
                <input type="range" min={30000} max={1000000} step={10000} value={params.monthlyIncome} onChange={e => onUpdate("monthlyIncome", Number(e.target.value))} className="w-full h-1.5 bg-border rounded-full appearance-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3.5 [&::-webkit-slider-thumb]:h-3.5 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-primary [&::-webkit-slider-thumb]:shadow-[0_0_10px_rgba(0,229,255,0.5)]" />
              </div>
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-muted-foreground">Withdrawal Rate</span>
                  <span className="font-mono text-foreground">{params.withdrawalRate}%</span>
                </div>
                <input type="range" min={2} max={6} step={0.25} value={params.withdrawalRate} onChange={e => onUpdate("withdrawalRate", Number(e.target.value))} className="w-full h-1.5 bg-border rounded-full appearance-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3.5 [&::-webkit-slider-thumb]:h-3.5 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-primary [&::-webkit-slider-thumb]:shadow-[0_0_10px_rgba(0,229,255,0.5)]" />
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
