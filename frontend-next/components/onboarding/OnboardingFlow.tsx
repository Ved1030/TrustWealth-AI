"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "@/context/AuthContext";
import { OnboardingData } from "@/types/auth";
import { Brain, ArrowRight, ArrowLeft, Check, Sparkles, BarChart3, Target, TrendingUp, Users } from "lucide-react";

const steps = [
  {
    title: "Investment Experience",
    subtitle: "Tell us about your investing background",
    icon: BarChart3,
  },
  {
    title: "Risk Appetite",
    subtitle: "How do you approach risk?",
    icon: TrendingUp,
  },
  {
    title: "Sectors of Interest",
    subtitle: "Which sectors interest you most?",
    icon: Target,
  },
  {
    title: "Investment Goals",
    subtitle: "What are your financial goals?",
    icon: Users,
  },
];

const experiences = ["Beginner", "Intermediate", "Advanced", "Expert"];
const riskLevels = [
  { value: "conservative", label: "Conservative", desc: "Capital preservation, low volatility" },
  { value: "moderate", label: "Moderate", desc: "Balanced growth with manageable risk" },
  { value: "aggressive", label: "Aggressive", desc: "High growth potential, higher volatility" },
];

const sectors = [
  "Technology", "Healthcare", "Finance", "Energy", "Consumer Goods",
  "Real Estate", "Utilities", "Materials", "Industrials", "Communication",
];

const goals = [
  "Long-term growth", "Retirement planning", "Income generation",
  "Wealth preservation", "Tax optimization", "Education funding",
  "Estate planning", "Short-term trading", "Diversification",
];

export function OnboardingFlow() {
  const { completeOnboarding } = useAuth();
  const [step, setStep] = useState(0);
  const [loading, setLoading] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [data, setData] = useState<OnboardingData>({
    experience: "",
    riskAppetite: "",
    sectors: [],
    goals: [],
    portfolioSize: "",
  });

  const update = (key: keyof OnboardingData, value: any) => {
    setData((prev) => ({ ...prev, [key]: value }));
  };

  const toggleArray = (key: "sectors" | "goals", value: string) => {
    setData((prev) => ({
      ...prev,
      [key]: prev[key].includes(value)
        ? prev[key].filter((v) => v !== value)
        : [...prev[key], value],
    }));
  };

  const canProceed = () => {
    switch (step) {
      case 0: return !!data.experience;
      case 1: return !!data.riskAppetite;
      case 2: return data.sectors.length > 0;
      case 3: return data.goals.length > 0;
      default: return false;
    }
  };

  const handleFinish = async () => {
    setLoading(true);
    try {
      await completeOnboarding(data);
      setCompleted(true);
    } catch {
      // handled by context
    } finally {
      setLoading(false);
    }
  };

  if (completed) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#050816] p-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="text-center max-w-md"
        >
          <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-[#00E5FF] to-[#00FF9C] flex items-center justify-center mx-auto mb-6 shadow-xl shadow-[#00E5FF]/20">
            <Check size={40} className="text-[#050816]" />
          </div>
          <h2 className="text-2xl font-black text-white mb-3">You&apos;re All Set!</h2>
          <p className="text-[#64748B] mb-2">Your preferences have been saved.</p>
          <p className="text-sm text-[#64748B] mb-8">Redirecting to your AI terminal...</p>
          <div className="flex justify-center">
            <div className="w-6 h-6 border-2 border-[#00E5FF] border-t-transparent rounded-full animate-spin" />
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#050816] flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-grid opacity-20 pointer-events-none" />
      <div className="fixed inset-0 bg-glow-cyan pointer-events-none" />

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative w-full max-w-[520px]"
      >
        <div className="relative rounded-2xl border border-[#1E293B] bg-[#0B1120]/80 backdrop-blur-xl p-8 shadow-2xl">
          <div className="absolute inset-0 rounded-2xl bg-gradient-to-b from-[#00E5FF]/[0.02] to-transparent pointer-events-none" />

          <div className="flex items-center gap-3 mb-8">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#00E5FF] to-[#00FF9C] flex items-center justify-center">
              <Sparkles size={20} className="text-[#050816]" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-white">Personalize Your Terminal</h1>
              <p className="text-xs text-[#64748B]">Step {step + 1} of {steps.length}</p>
            </div>
          </div>

          <div className="flex gap-1.5 mb-8">
            {steps.map((_, i) => (
              <div
                key={i}
                className={`h-1 flex-1 rounded-full transition-all ${
                  i <= step ? "bg-gradient-to-r from-[#00E5FF] to-[#00FF9C]" : "bg-[#1E293B]"
                }`}
              />
            ))}
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={step}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
            >
              {step === 0 && (
                <div className="space-y-3">
                  <h2 className="text-lg font-bold text-white mb-1">{steps[0].title}</h2>
                  <p className="text-sm text-[#64748B] mb-4">{steps[0].subtitle}</p>
                  {experiences.map((exp) => (
                    <button
                      key={exp}
                      onClick={() => update("experience", exp.toLowerCase())}
                      className={`w-full text-left px-4 py-3.5 rounded-xl border text-sm font-medium transition-all cursor-pointer ${
                        data.experience === exp.toLowerCase()
                          ? "border-[#00E5FF]/50 bg-[#00E5FF]/5 text-[#00E5FF]"
                          : "border-[#1E293B] bg-[#050816] text-[#64748B] hover:border-[#1E293B]/80"
                      }`}
                    >
                      {exp}
                    </button>
                  ))}
                </div>
              )}

              {step === 1 && (
                <div className="space-y-3">
                  <h2 className="text-lg font-bold text-white mb-1">{steps[1].title}</h2>
                  <p className="text-sm text-[#64748B] mb-4">{steps[1].subtitle}</p>
                  {riskLevels.map((risk) => (
                    <button
                      key={risk.value}
                      onClick={() => update("riskAppetite", risk.value)}
                      className={`w-full text-left px-4 py-3.5 rounded-xl border transition-all cursor-pointer ${
                        data.riskAppetite === risk.value
                          ? "border-[#00E5FF]/50 bg-[#00E5FF]/5"
                          : "border-[#1E293B] bg-[#050816] hover:border-[#1E293B]/80"
                      }`}
                    >
                      <p className={`text-sm font-semibold ${
                        data.riskAppetite === risk.value ? "text-[#00E5FF]" : "text-white"
                      }`}>{risk.label}</p>
                      <p className="text-xs text-[#64748B] mt-0.5">{risk.desc}</p>
                    </button>
                  ))}
                </div>
              )}

              {step === 2 && (
                <div className="space-y-3">
                  <h2 className="text-lg font-bold text-white mb-1">{steps[2].title}</h2>
                  <p className="text-sm text-[#64748B] mb-4">{steps[2].subtitle}</p>
                  <div className="grid grid-cols-2 gap-2">
                    {sectors.map((sector) => (
                      <button
                        key={sector}
                        onClick={() => toggleArray("sectors", sector)}
                        className={`px-4 py-3 rounded-xl border text-sm font-medium transition-all cursor-pointer ${
                          data.sectors.includes(sector)
                            ? "border-[#00E5FF]/50 bg-[#00E5FF]/5 text-[#00E5FF]"
                            : "border-[#1E293B] bg-[#050816] text-[#64748B] hover:border-[#1E293B]/80"
                        }`}
                      >
                        {sector}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {step === 3 && (
                <div className="space-y-3">
                  <h2 className="text-lg font-bold text-white mb-1">{steps[3].title}</h2>
                  <p className="text-sm text-[#64748B] mb-4">{steps[3].subtitle}</p>
                  <div className="grid grid-cols-2 gap-2">
                    {goals.map((goal) => (
                      <button
                        key={goal}
                        onClick={() => toggleArray("goals", goal)}
                        className={`px-4 py-3 rounded-xl border text-sm font-medium transition-all cursor-pointer ${
                          data.goals.includes(goal)
                            ? "border-[#00E5FF]/50 bg-[#00E5FF]/5 text-[#00E5FF]"
                            : "border-[#1E293B] bg-[#050816] text-[#64748B] hover:border-[#1E293B]/80"
                        }`}
                      >
                        {goal}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </motion.div>
          </AnimatePresence>

          <div className="flex items-center justify-between mt-8 pt-6 border-t border-[#1E293B]">
            <button
              onClick={() => setStep(Math.max(0, step - 1))}
              disabled={step === 0}
              className="flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium text-[#64748B] hover:text-white disabled:opacity-30 transition-all cursor-pointer"
            >
              <ArrowLeft size={16} />
              Back
            </button>

            {step < steps.length - 1 ? (
              <button
                onClick={() => setStep(step + 1)}
                disabled={!canProceed()}
                className="flex items-center gap-1.5 px-5 py-2.5 text-sm font-bold text-[#050816] bg-gradient-to-r from-[#00E5FF] to-[#00FF9C] rounded-xl disabled:opacity-30 transition-all cursor-pointer"
              >
                Continue
                <ArrowRight size={16} />
              </button>
            ) : (
              <button
                onClick={handleFinish}
                disabled={!canProceed() || loading}
                className="flex items-center gap-1.5 px-5 py-2.5 text-sm font-bold text-[#050816] bg-gradient-to-r from-[#00E5FF] to-[#00FF9C] rounded-xl disabled:opacity-30 transition-all cursor-pointer"
              >
                {loading ? (
                  <div className="w-4 h-4 border-2 border-[#050816] border-t-transparent rounded-full animate-spin" />
                ) : (
                  <>
                    Launch Terminal
                    <Sparkles size={16} />
                  </>
                )}
              </button>
            )}
          </div>

          <div className="mt-4 pt-4 border-t border-[#1E293B] text-center">
            <button
              onClick={handleFinish}
              className="text-xs text-[#475569] hover:text-[#64748B] transition-colors cursor-pointer"
            >
              Skip for now &rarr;
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
