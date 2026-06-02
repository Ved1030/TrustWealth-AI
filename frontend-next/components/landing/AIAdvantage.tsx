"use client";

import { motion } from "framer-motion";
import { Brain, BarChart3, Shield, TrendingUp, Activity, Sparkles } from "lucide-react";

const advantages = [
  {
    icon: Brain,
    title: "AI-Driven Analytics",
    description: "Advanced machine learning models process millions of data points to identify patterns and opportunities invisible to human analysis.",
    gradient: "from-[#00E5FF] to-[#818CF8]",
  },
  {
    icon: Shield,
    title: "Risk Prediction",
    description: "Proprietary AI models predict market downturns, sector rotations, and portfolio vulnerabilities before they materialize.",
    gradient: "from-[#818CF8] to-[#F472B6]",
  },
  {
    icon: TrendingUp,
    title: "Portfolio Optimization",
    description: "AI continuously optimizes portfolio allocation based on risk tolerance, market conditions, and investment goals.",
    gradient: "from-[#00FF9C] to-[#00E5FF]",
  },
  {
    icon: Activity,
    title: "Real-Time Monitoring",
    description: "24/7 market surveillance with instant alerts on portfolio-threatening events, anomalies, and opportunities.",
    gradient: "from-[#FFC857] to-[#FF4D4D]",
  },
  {
    icon: BarChart3,
    title: "Institutional-Grade Tools",
    description: "The same analytics used by hedge funds and asset managers, now accessible through an intuitive AI-powered interface.",
    gradient: "from-[#00E5FF] to-[#00FF9C]",
  },
  {
    icon: Sparkles,
    title: "Explainable AI",
    description: "Every recommendation comes with clear reasoning, confidence scores, and supporting data — no black boxes.",
    gradient: "from-[#F472B6] to-[#FFC857]",
  },
];

export function AIAdvantage() {
  return (
    <section className="relative py-24 lg:py-32 overflow-hidden">
      <div className="absolute inset-0 bg-grid opacity-20 pointer-events-none" />
      <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-[#00E5FF]/20 to-transparent" />
      <div className="absolute inset-0 bg-gradient-to-b from-[#050816] via-[#0B1120]/30 to-[#050816] pointer-events-none" />

      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-[#00E5FF]/[0.02] rounded-full blur-3xl pointer-events-none" />

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-16"
        >
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-[#00E5FF]/20 bg-[#00E5FF]/5 mb-4">
            <span className="text-xs font-semibold text-[#00E5FF] tracking-wider">THE AI ADVANTAGE</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-black text-white mb-4">
            Why AI-Powered{" "}
            <span className="bg-gradient-to-r from-[#00E5FF] to-[#00FF9C] bg-clip-text text-transparent">
              Investing
            </span>
          </h2>
          <p className="text-[#64748B] max-w-2xl mx-auto">
            Traditional portfolio management is reactive. AI-powered wealth intelligence is predictive, personalized, and precise.
          </p>
        </motion.div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {advantages.map((item, i) => {
            const Icon = item.icon;
            return (
              <motion.div
                key={item.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.05 }}
                className="group relative rounded-2xl border border-[#1E293B] bg-[#0B1120]/40 p-6 hover:bg-[#0B1120]/80 transition-all duration-300"
              >
                <div className={`w-11 h-11 rounded-xl bg-gradient-to-br ${item.gradient} flex items-center justify-center mb-4`}>
                  <Icon size={20} className="text-[#050816]" />
                </div>
                <h3 className="text-sm font-bold text-white mb-2">{item.title}</h3>
                <p className="text-xs text-[#64748B] leading-relaxed">{item.description}</p>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
