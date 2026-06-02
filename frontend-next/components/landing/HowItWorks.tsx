"use client";

import { motion } from "framer-motion";
import { Briefcase, Brain, TrendingUp, ArrowDown } from "lucide-react";

const steps = [
  {
    icon: Briefcase,
    title: "Connect Your Portfolio",
    description: "Upload your holdings or link your brokerage account. Our AI instantly analyzes your current allocation, risk exposure, and performance metrics.",
    gradient: "from-[#00E5FF] to-[#818CF8]",
    number: "01",
  },
  {
    icon: Brain,
    title: "AI Analyzes the Markets",
    description: "Our machine learning engines process real-time market data, news sentiment, economic indicators, and historical patterns to identify opportunities.",
    gradient: "from-[#818CF8] to-[#F472B6]",
    number: "02",
  },
  {
    icon: TrendingUp,
    title: "Get Institutional Insights",
    description: "Receive AI-generated recommendations, risk assessments, and optimization strategies — all explained in plain language with supporting data.",
    gradient: "from-[#00FF9C] to-[#00E5FF]",
    number: "03",
  },
];

export function HowItWorks() {
  return (
    <section id="how-it-works" className="relative py-24 lg:py-32 overflow-hidden">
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
            <span className="text-xs font-semibold text-[#00E5FF] tracking-wider">HOW IT WORKS</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-black text-white mb-4">
            Three Steps to{" "}
            <span className="bg-gradient-to-r from-[#00E5FF] to-[#00FF9C] bg-clip-text text-transparent">
              Smarter Investing
            </span>
          </h2>
          <p className="text-[#64748B] max-w-2xl mx-auto">
            Get started in minutes. No complex setup, no financial advisor required.
          </p>
        </motion.div>

        <div className="grid lg:grid-cols-3 gap-8 lg:gap-12 relative">
          <div className="hidden lg:block absolute top-1/2 left-[15%] right-[15%] -translate-y-1/2 h-px bg-gradient-to-r from-[#00E5FF]/0 via-[#00E5FF]/30 to-[#00E5FF]/0" />

          {steps.map((step, i) => {
            const Icon = step.icon;
            return (
              <motion.div
                key={step.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.15 }}
                className="relative flex flex-col items-center text-center"
              >
                <div className={`w-16 h-16 rounded-2xl bg-gradient-to-br ${step.gradient} flex items-center justify-center mb-6 shadow-xl`}>
                  <Icon size={28} className="text-[#050816]" />
                </div>

                <span className="text-[10px] font-bold text-[#00E5FF] tracking-widest mb-2 font-mono">
                  {step.number}
                </span>

                <h3 className="text-lg font-bold text-white mb-3">{step.title}</h3>
                <p className="text-sm text-[#64748B] leading-relaxed max-w-sm">{step.description}</p>

                {i < steps.length - 1 && (
                  <div className="hidden lg:block absolute -right-6 top-8">
                    <ArrowDown size={20} className="text-[#00E5FF]/30 rotate-[-90deg]" />
                  </div>
                )}
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
