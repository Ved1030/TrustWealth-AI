"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Beaker, TrendingDown, AlertTriangle, Shield, Clock, DollarSign, Gauge, Skull } from "lucide-react";
import { postScenario } from "@/services/risk";
import type { ScenarioData } from "@/types/risk";

const SCENARIOS = [
  { id: "2008_crisis", label: "2008 Crisis", icon: Skull, color: "text-red-400", border: "border-red-500/30", desc: "Global financial meltdown" },
  { id: "covid_crash", label: "COVID Crash", icon: AlertTriangle, color: "text-amber-400", border: "border-amber-500/30", desc: "Pandemic market collapse" },
  { id: "rate_hike", label: "Rate Hike", icon: TrendingDown, color: "text-purple-400", border: "border-purple-500/30", desc: "Aggressive monetary tightening" },
  { id: "oil_shock", label: "Oil Shock", icon: TrendingDown, color: "text-cyan-400", border: "border-cyan-500/30", desc: "Crude price spike" },
  { id: "war_event", label: "War Event", icon: Shield, color: "text-pink-400", border: "border-pink-500/30", desc: "Geopolitical conflict" },
  { id: "nifty_crash", label: "NIFTY Crash", icon: TrendingDown, color: "text-red-500", border: "border-red-600/30", desc: "10% benchmark collapse" },
  { id: "banking_collapse", label: "Banking Crisis", icon: DollarSign, color: "text-amber-500", border: "border-amber-600/30", desc: "Financial sector failure" },
];

export default function CrisisSimulationEngine() {
  const [selected, setSelected] = useState("2008_crisis");
  const [data, setData] = useState<ScenarioData | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setLoading(true);
    postScenario(selected)
      .then(setData)
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, [selected]);

  const recoveryDays = data ? Math.round(data.expected_loss * 1.8) : 0;
  const capitalAtRisk = data ? Math.round(data.expected_loss * 1.2) : 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.35 }}
      className="relative overflow-hidden rounded-2xl border border-border bg-card"
    >
      <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-purple-500/30 to-transparent" />
      <div className="p-6">
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-500/20 to-pink-500/20 border border-purple-500/20 flex items-center justify-center">
              <Beaker className="w-5 h-5 text-purple-400" />
            </div>
            <div>
              <h3 className="text-base font-bold text-foreground">Crisis Simulation Engine</h3>
              <p className="text-xs text-muted-foreground">Multi-scenario portfolio stress testing</p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 mb-5">
          {SCENARIOS.map((s) => {
            const Icon = s.icon;
            const isActive = selected === s.id;
            return (
              <button
                key={s.id}
                onClick={() => setSelected(s.id)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all duration-200 border ${
                  isActive
                    ? `${s.border} ${s.color} bg-card`
                    : "border-border text-muted-foreground hover:border-border/80 hover:text-foreground bg-deep"
                }`}
              >
                <Icon className="w-3 h-3" />
                {s.label}
              </button>
            );
          })}
        </div>

        <AnimatePresence mode="wait">
          {loading ? (
            <motion.div key="loading" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="animate-pulse">
              <div className="h-36 bg-deep rounded-xl" />
            </motion.div>
          ) : data ? (
            <motion.div key={data.scenario} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
                <div className="flex flex-col items-center justify-center p-4 rounded-xl bg-deep border border-border/50">
                  <TrendingDown className="w-4 h-4 text-red-400 mb-1" />
                  <span className="text-2xl font-bold font-mono text-red-400">-{data.expected_loss}%</span>
                  <span className="text-[10px] text-muted-foreground mt-1">Portfolio Damage</span>
                </div>
                <div className="flex flex-col items-center justify-center p-4 rounded-xl bg-deep border border-border/50">
                  <Gauge className={`w-4 h-4 mb-1 ${data.severity === "high" ? "text-red-400" : data.severity === "medium" ? "text-amber-400" : "text-emerald-400"}`} />
                  <span className={`text-2xl font-bold font-mono ${data.severity === "high" ? "text-red-400" : data.severity === "medium" ? "text-amber-400" : "text-emerald-400"}`}>
                    {data.severity === "high" ? "CRITICAL" : data.severity === "medium" ? "MODERATE" : "MINOR"}
                  </span>
                  <span className="text-[10px] text-muted-foreground mt-1">Severity Rating</span>
                </div>
                <div className="flex flex-col items-center justify-center p-4 rounded-xl bg-deep border border-border/50">
                  <Clock className="w-4 h-4 text-amber-400 mb-1" />
                  <span className="text-2xl font-bold font-mono text-amber-400">{recoveryDays}d</span>
                  <span className="text-[10px] text-muted-foreground mt-1">Recovery Estimate</span>
                </div>
                <div className="flex flex-col items-center justify-center p-4 rounded-xl bg-deep border border-border/50">
                  <DollarSign className="w-4 h-4 text-purple-400 mb-1" />
                  <span className="text-2xl font-bold font-mono text-purple-400">{capitalAtRisk}%</span>
                  <span className="text-[10px] text-muted-foreground mt-1">Capital at Risk</span>
                </div>
              </div>

              <div className={`p-3 rounded-xl border ${
                data.severity === "high" ? "bg-red-500/5 border-red-500/20" :
                data.severity === "medium" ? "bg-amber-500/5 border-amber-500/20" :
                "bg-emerald-500/5 border-emerald-500/20"
              }`}>
                <div className="flex items-center gap-2">
                  <Shield className={`w-4 h-4 ${
                    data.severity === "high" ? "text-red-400" :
                    data.severity === "medium" ? "text-amber-400" : "text-emerald-400"
                  }`} />
                  <span className={`text-xs font-medium ${
                    data.severity === "high" ? "text-red-400" :
                    data.severity === "medium" ? "text-amber-400" : "text-emerald-400"
                  }`}>
                    {data.severity === "high"
                      ? "Immediate defensive action recommended - portfolio is vulnerable to this scenario"
                      : data.severity === "medium"
                      ? "Moderate vulnerability detected - consider partial hedging"
                      : "Portfolio shows resilience against this scenario"}
                  </span>
                </div>
              </div>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}
