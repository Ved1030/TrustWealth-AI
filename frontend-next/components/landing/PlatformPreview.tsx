"use client";

import { motion } from "framer-motion";
import { Shield, LineChart, UserCheck, Zap, LayoutDashboard } from "lucide-react";

const previews = [
  {
    icon: LayoutDashboard,
    title: "AI Terminal Dashboard",
    description: "Real-time portfolio overview with AI-powered insights, live market data, and intelligent alerts.",
    gradient: "from-[#00E5FF] to-[#00FF9C]",
    features: ["Live P&L tracking", "AI confidence indicators", "Market pulse", "Volatility analysis"],
  },
  {
    icon: LineChart,
    title: "Market Intelligence",
    description: "Comprehensive market analysis with sentiment gauges, sector rotation, and anomaly detection.",
    gradient: "from-[#818CF8] to-[#F472B6]",
    features: ["Sentiment analysis", "Sector smart money", "Breakout detection", "Global news feed"],
  },
  {
    icon: Zap,
    title: "Stress Testing Lab",
    description: "Simulate extreme market scenarios and test your portfolio against black swan events.",
    gradient: "from-[#FFC857] to-[#FF4D4D]",
    features: ["Scenario simulation", "Crisis replay", "Survival scoring", "Defense optimization"],
  },
  {
    icon: UserCheck,
    title: "Trust Analytics",
    description: "Institutional-grade trust scoring with ESG evaluation and manipulation detection.",
    gradient: "from-[#00FF9C] to-[#00E5FF]",
    features: ["Trust score engine", "Red flag detection", "ESG evaluation", "Reliability analysis"],
  },
];

export function PlatformPreview() {
  return (
    <section id="platform" className="relative py-24 lg:py-32 overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-b from-[#050816] via-[#0B1120]/50 to-[#050816] pointer-events-none" />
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
            <span className="text-xs font-semibold text-[#00E5FF] tracking-wider">PLATFORM PREVIEW</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-black text-white mb-4">
            Explore the{" "}
            <span className="bg-gradient-to-r from-[#00E5FF] to-[#00FF9C] bg-clip-text text-transparent">
              Terminal
            </span>
          </h2>
          <p className="text-[#64748B] max-w-2xl mx-auto">
            Every module is designed for speed, clarity, and actionable intelligence.
          </p>
        </motion.div>

        <div className="space-y-6">
          {previews.map((preview, i) => {
            const Icon = preview.icon;
            return (
              <motion.div
                key={preview.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                className="group relative rounded-2xl border border-[#1E293B] bg-[#0B1120]/60 p-6 lg:p-8 hover:border-[#00E5FF]/20 transition-all duration-300"
              >
                <div className="grid lg:grid-cols-5 gap-6 lg:gap-10 items-center">
                  <div className="lg:col-span-2">
                    <div className={`w-11 h-11 rounded-xl bg-gradient-to-br ${preview.gradient} flex items-center justify-center mb-4`}>
                      <Icon size={20} className="text-[#050816]" />
                    </div>
                    <h3 className="text-xl font-bold text-white mb-3">{preview.title}</h3>
                    <p className="text-sm text-[#64748B] mb-4">{preview.description}</p>
                    <div className="space-y-2">
                      {preview.features.map((f) => (
                        <div key={f} className="flex items-center gap-2">
                          <div className="w-1 h-1 rounded-full bg-[#00E5FF]" />
                          <span className="text-xs text-[#94A3B8]">{f}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="lg:col-span-3">
                    <div className="rounded-xl border border-[#1E293B] bg-[#050816] p-4 lg:p-6 overflow-hidden">
                      <div className="flex items-center gap-2 mb-4 pb-3 border-b border-[#1E293B]">
                        <div className="flex gap-1.5">
                          <div className="w-2 h-2 rounded-full bg-[#FF4D4D]" />
                          <div className="w-2 h-2 rounded-full bg-[#FFC857]" />
                          <div className="w-2 h-2 rounded-full bg-[#00FF9C]" />
                        </div>
                        <span className="text-[10px] text-[#475569] font-mono ml-2">{preview.title}</span>
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        {[1, 2, 3, 4].map((j) => (
                          <div key={j} className="h-16 rounded-lg bg-[#0B1120] border border-[#1E293B] p-3">
                            <div className="w-16 h-2 rounded bg-[#1E293B] mb-2" />
                            <div className="w-24 h-3 rounded bg-gradient-to-r from-[#00E5FF]/30 to-[#00FF9C]/30" />
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
