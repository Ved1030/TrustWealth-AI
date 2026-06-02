"use client";

import { motion } from "framer-motion";
import {
  Brain, Shield, Zap, UserCheck, MessageSquare, LineChart, Target, BarChart3,
} from "lucide-react";

const features = [
  {
    icon: Brain,
    title: "AI Recommendations",
    description: "Machine learning models analyze market patterns to deliver personalized investment opportunities with explainable rationale.",
    gradient: "from-[#00E5FF] to-[#00FF9C]",
  },
  {
    icon: Shield,
    title: "Risk Center",
    description: "Real-time portfolio risk monitoring with VaR calculations, drawdown analysis, and correlation matrices.",
    gradient: "from-[#818CF8] to-[#F472B6]",
  },
  {
    icon: Zap,
    title: "Stress Testing",
    description: "Simulate market crises, black swan events, and sector shocks to test portfolio resilience under extreme conditions.",
    gradient: "from-[#FFC857] to-[#FF4D4D]",
  },
  {
    icon: UserCheck,
    title: "Trust Analytics",
    description: "Institutional-grade trust scoring with ESG evaluation, manipulation detection, and counterparty reliability analysis.",
    gradient: "from-[#00FF9C] to-[#00E5FF]",
  },
  {
    icon: MessageSquare,
    title: "AI Assistant",
    description: "Conversational AI wealth copilot that answers portfolio questions, explains market moves, and suggests strategies.",
    gradient: "from-[#F472B6] to-[#818CF8]",
  },
  {
    icon: LineChart,
    title: "Market Intelligence",
    description: "Comprehensive market coverage with sentiment analysis, sector rotation tracking, and anomaly detection.",
    gradient: "from-[#00E5FF] to-[#818CF8]",
  },
  {
    icon: Target,
    title: "Goal Planner",
    description: "AI-powered financial planning with goal simulation, wealth projections, and milestone tracking.",
    gradient: "from-[#00FF9C] to-[#FFC857]",
  },
  {
    icon: BarChart3,
    title: "Portfolio Analytics",
    description: "Deep portfolio analysis with attribution, factor exposure, concentration risk, and optimization suggestions.",
    gradient: "from-[#FFC857] to-[#00E5FF]",
  },
];

export function FeaturesSection() {
  return (
    <section id="features" className="relative py-24 lg:py-32 overflow-hidden">
      <div className="absolute inset-0 bg-grid opacity-20 pointer-events-none" />
      <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-[#00E5FF]/20 to-transparent" />

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-16"
        >
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-[#00E5FF]/20 bg-[#00E5FF]/5 mb-4">
            <span className="text-xs font-semibold text-[#00E5FF] tracking-wider">PLATFORM CAPABILITIES</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-black text-white mb-4">
            Institutional Intelligence,{" "}
            <span className="bg-gradient-to-r from-[#00E5FF] to-[#00FF9C] bg-clip-text text-transparent">
              Democratized
            </span>
          </h2>
          <p className="text-[#64748B] max-w-2xl mx-auto">
            Everything you need to manage your portfolio like a hedge fund — powered by advanced AI algorithms.
          </p>
        </motion.div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {features.map((feature, i) => {
            const Icon = feature.icon;
            return (
              <motion.div
                key={feature.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.05 }}
                className="group relative rounded-2xl border border-[#1E293B] bg-[#0B1120]/60 p-6 hover:border-[#00E5FF]/30 transition-all duration-300 hover:shadow-[0_0_30px_rgba(0,229,255,0.05)]"
              >
                <div className="absolute inset-0 rounded-2xl bg-gradient-to-b from-[#00E5FF]/[0.02] to-transparent opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" />

                <div className={`w-11 h-11 rounded-xl bg-gradient-to-br ${feature.gradient} bg-opacity-10 flex items-center justify-center mb-4 shadow-lg`}>
                  <Icon size={20} className="text-[#050816]" />
                </div>

                <h3 className="text-sm font-bold text-white mb-2">{feature.title}</h3>
                <p className="text-xs text-[#64748B] leading-relaxed">{feature.description}</p>

                <div className="absolute bottom-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-[#00E5FF]/0 group-hover:via-[#00E5FF]/30 to-transparent transition-all duration-500" />
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
