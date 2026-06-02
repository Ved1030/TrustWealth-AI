"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Sparkles, Send, X, Loader2, Target } from "lucide-react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";

interface GeneratedGoal {
  name: string;
  type: string;
  target: number;
  monthlySIP: number;
  riskProfile: string;
  duration: number;
  allocation: { equity: number; debt: number; gold: number; liquid: number };
}

export function SmartGoalGenerator({ onGenerate }: { onGenerate?: (goal: GeneratedGoal) => void }) {
  const [open, setOpen] = useState(false);
  const [prompt, setPrompt] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<GeneratedGoal | null>(null);

  const handleGenerate = async () => {
    if (!prompt.trim()) return;
    setLoading(true);
    await new Promise(r => setTimeout(r, 1500));
    const mock: GeneratedGoal = {
      name: prompt.includes("retire") ? "Retirement Corpus" : "Custom Goal",
      type: prompt.includes("retire") ? "retirement" : prompt.includes("home") ? "home" : prompt.includes("education") ? "education" : "custom",
      target: prompt.includes("retire") ? 50000000 : 2000000,
      monthlySIP: 25000,
      riskProfile: "medium",
      duration: 20,
      allocation: { equity: 65, debt: 20, gold: 10, liquid: 5 },
    };
    setResult(mock);
    setLoading(false);
  };

  const handleApply = () => {
    if (result && onGenerate) onGenerate(result);
    setOpen(false);
    setPrompt("");
    setResult(null);
  };

  if (!open) {
    return (
      <Button
        variant="primary"
        size="sm"
        onClick={() => setOpen(true)}
        className="flex items-center gap-2"
      >
        <Sparkles size={14} />
        AI Goal Generator
      </Button>
    );
  }

  return (
    <Card glow className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm" glass={false}>
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-lg mx-4"
      >
        <Card className="border-primary/20 shadow-[0_0_60px_rgba(0,229,255,0.08)]">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Sparkles size={16} className="text-primary" />
              AI Goal Generator
            </CardTitle>
            <button onClick={() => setOpen(false)} className="text-muted-foreground hover:text-foreground transition-colors">
              <X size={16} />
            </button>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground mb-4">
              Describe your financial goal and AI will create a complete plan.
            </p>

            <div className="flex gap-2 mb-4">
              <input
                value={prompt}
                onChange={e => setPrompt(e.target.value)}
                placeholder='e.g. "I want to retire at 45"'
                className="flex-1 h-12 bg-white/[0.03] border border-border/60 rounded-xl px-4 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary/40 transition-colors"
                onKeyDown={e => e.key === "Enter" && handleGenerate()}
              />
              <Button onClick={handleGenerate} loading={loading} size="md" className="px-4">
                <Send size={14} />
              </Button>
            </div>

            <AnimatePresence>
              {loading && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="flex items-center justify-center gap-2 py-8"
                >
                  <Loader2 size={20} className="animate-spin text-primary" />
                  <span className="text-xs text-muted-foreground font-mono">AI analyzing your goal...</span>
                </motion.div>
              )}

              {result && !loading && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="rounded-xl border border-border/60 bg-white/[0.02] p-4 space-y-3"
                >
                  <div className="flex items-center gap-2">
                    <Target size={14} className="text-primary" />
                    <span className="text-sm font-bold text-foreground">{result.name}</span>
                    <Badge variant="primary" className="text-[9px]">{result.type}</Badge>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div>
                      <span className="text-muted-foreground">Target Corpus</span>
                      <p className="font-mono font-bold text-foreground">₹{(result.target / 10000000).toFixed(1)}Cr</p>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Monthly SIP</span>
                      <p className="font-mono font-bold text-foreground">₹{(result.monthlySIP / 1000).toFixed(0)}K</p>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Duration</span>
                      <p className="font-mono font-bold text-foreground">{result.duration} yrs</p>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Risk Profile</span>
                      <p className="font-mono font-bold text-foreground uppercase">{result.riskProfile}</p>
                    </div>
                  </div>
                  <div className="border-t border-border/40 pt-2">
                    <p className="text-[10px] text-muted-foreground mb-1">AI Allocation: {result.allocation.equity}% Equity / {result.allocation.debt}% Debt / {result.allocation.gold}% Gold / {result.allocation.liquid}% Liquid</p>
                  </div>
                  <Button onClick={handleApply} variant="primary" size="sm" className="w-full">
                    <Sparkles size={12} />
                    Apply AI Plan
                  </Button>
                </motion.div>
              )}
            </AnimatePresence>
          </CardContent>
        </Card>
      </motion.div>
    </Card>
  );
}
