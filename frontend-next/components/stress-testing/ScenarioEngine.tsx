"use client";

import { useState, useMemo } from "react";
import { motion } from "framer-motion";
import {
  Brain, Zap,
} from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import type { CrashScenario, StressTestResult, Holding } from "@/types/stress-test";
import { getScenarios, computeFullStressTest } from "@/services/stress-test";

interface ScenarioEngineProps {
  holdings: Holding[];
  onResult: (result: StressTestResult) => void;
  loading?: boolean;
}

export function ScenarioEngine({ holdings, onResult, loading }: ScenarioEngineProps) {
  const [selectedPortfolio, setSelectedPortfolio] = useState("My Portfolio");
  const [selectedScenario, setSelectedScenario] = useState<CrashScenario>(getScenarios()[0]);
  const [severity, setSeverity] = useState(50);
  const [duration, setDuration] = useState(6);
  const [simulating, setSimulating] = useState(false);

  const scenarios = useMemo(() => getScenarios(), []);

  const handleSimulate = async () => {
    setSimulating(true);
    await new Promise(r => setTimeout(r, 800));
    const result = computeFullStressTest(holdings, selectedScenario, severity, duration);
    onResult(result);
    setSimulating(false);
  };

  return (
    <Card className="overflow-hidden border-primary/20" glow>
      <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-primary/50 to-transparent" />
      <div className="p-6 lg:p-8">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-primary/20 to-success/20 border border-primary/30 flex items-center justify-center">
            <Brain className="w-6 h-6 text-primary" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-foreground">AI Scenario Engine</h2>
            <p className="text-xs text-muted-foreground">Institutional-grade market crash simulation</p>
          </div>
          <Badge variant="danger" className="ml-auto">LIVE SIMULATION</Badge>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-4 mb-6">
          <div className="space-y-1.5">
            <label className="text-[10px] font-mono uppercase tracking-widest text-muted-foreground">Portfolio</label>
            <select
              value={selectedPortfolio}
              onChange={e => setSelectedPortfolio(e.target.value)}
              className="w-full bg-background border border-border rounded-xl px-3 py-2.5 text-foreground text-sm font-medium focus:outline-none focus:border-primary/50 transition-colors"
            >
              <option value="My Portfolio">My Portfolio</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-[10px] font-mono uppercase tracking-widest text-muted-foreground">Crisis Scenario</label>
            <select
              value={selectedScenario.id}
              onChange={e => {
                const sc = scenarios.find(s => s.id === e.target.value);
                if (sc) setSelectedScenario(sc);
              }}
              className="w-full bg-background border border-border rounded-xl px-3 py-2.5 text-foreground text-sm font-medium focus:outline-none focus:border-primary/50 transition-colors"
            >
              {scenarios.map(s => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-[10px] font-mono uppercase tracking-widest text-muted-foreground">
              Severity <span className="text-danger">{severity}%</span>
            </label>
            <input
              type="range"
              min={10}
              max={100}
              value={severity}
              onChange={e => setSeverity(Number(e.target.value))}
              className="w-full h-2 bg-background rounded-full appearance-none cursor-pointer accent-danger [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-danger [&::-webkit-slider-thumb]:shadow-[0_0_10px_rgba(255,77,77,0.5)]"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-[10px] font-mono uppercase tracking-widest text-muted-foreground">
              Duration <span className="text-warning">{duration}mo</span>
            </label>
            <input
              type="range"
              min={1}
              max={24}
              value={duration}
              onChange={e => setDuration(Number(e.target.value))}
              className="w-full h-2 bg-background rounded-full appearance-none cursor-pointer accent-warning [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-warning [&::-webkit-slider-thumb]:shadow-[0_0_10px_rgba(255,200,87,0.5)]"
            />
          </div>

          <div className="flex items-end">
            <Button
              onClick={handleSimulate}
              loading={simulating}
              variant="danger"
              size="md"
              className="w-full"
            >
              <Zap className="w-4 h-4" />
              Simulate Crash
            </Button>
          </div>
        </div>

        {simulating && (
          <div className="flex items-center justify-center py-12">
            <div className="text-center">
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
                className="w-12 h-12 border-2 border-danger border-t-transparent rounded-full mx-auto mb-4"
              />
              <p className="text-sm text-muted-foreground font-mono">Running crisis simulation...</p>
              <div className="flex gap-1 mt-3 justify-center">
                {['Computing beta', 'Applying shock', 'Calculating damage', 'Analyzing resilience'].map((step, i) => (
                  <motion.div
                    key={step}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.3 }}
                    className="text-[10px] px-2 py-1 rounded-lg bg-card border border-border text-muted-foreground font-mono"
                  >
                    {step}
                  </motion.div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </Card>
  );
}
