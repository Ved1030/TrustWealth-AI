"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Beaker, AlertTriangle, TrendingDown, Shield } from "lucide-react";
import { postScenario } from "@/services/risk";
import type { ScenarioData } from "@/types/risk";

const SCENARIOS = [
  { id: "2008_crisis", label: "2008 Crisis", icon: TrendingDown, color: "text-red-400" },
  { id: "covid_crash", label: "COVID Crash", icon: TrendingDown, color: "text-amber-400" },
  { id: "rate_hike", label: "Rate Hike Shock", icon: TrendingDown, color: "text-purple-400" },
  { id: "oil_shock", label: "Oil Price Shock", icon: TrendingDown, color: "text-cyan-400" },
  { id: "war_event", label: "Geopolitical War", icon: TrendingDown, color: "text-pink-400" },
];

export default function ScenarioLaboratory() {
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

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.35 }}
      className="relative overflow-hidden rounded-2xl border border-border bg-card"
    >
      <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-purple-500/30 to-transparent" />
      <div className="p-6">
        <div className="flex items-center gap-3 mb-5">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-500/20 to-pink-500/20 border border-purple-500/20 flex items-center justify-center">
            <Beaker className="w-5 h-5 text-purple-400" />
          </div>
          <div>
            <h3 className="text-base font-bold text-foreground">AI Scenario Laboratory</h3>
            <p className="text-xs text-muted-foreground">Interactive crisis simulation engine</p>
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
                    ? `${s.color} border-current bg-card`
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
              <div className="h-32 bg-deep rounded-xl" />
            </motion.div>
          ) : data ? (
            <motion.div key={data.scenario} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="flex flex-col items-center justify-center p-5 rounded-xl bg-deep border border-border/50">
                <span className="text-4xl font-bold font-mono text-red-400">-{data.expected_loss}%</span>
                <span className="text-xs text-muted-foreground mt-2">Portfolio Damage</span>
              </div>
              <div className="flex flex-col items-center justify-center p-5 rounded-xl bg-deep border border-border/50">
                <span className={`text-4xl font-bold font-mono ${data.severity === "high" ? "text-red-400" : data.severity === "medium" ? "text-amber-400" : "text-emerald-400"}`}>
                  {data.severity === "high" ? "H" : data.severity === "medium" ? "M" : "L"}
                </span>
                <span className="text-xs text-muted-foreground mt-2 uppercase">Severity Rating</span>
              </div>
              <div className="flex flex-col items-center justify-center p-5 rounded-xl bg-deep border border-border/50">
                <Shield className={`w-8 h-8 ${data.severity === "high" ? "text-red-400" : "text-amber-400"}`} />
                <span className="text-xs text-muted-foreground mt-2">Defensive Action Needed</span>
              </div>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}
