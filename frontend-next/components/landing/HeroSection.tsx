"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, Play, TrendingUp, Shield, Brain, BarChart3 } from "lucide-react";

const tickerItems = [
  { symbol: "AAPL", price: "$198.45", change: "+2.34%", up: true },
  { symbol: "TSLA", price: "$345.12", change: "+5.67%", up: true },
  { symbol: "NVDA", price: "$892.33", change: "-1.23%", up: false },
  { symbol: "MSFT", price: "$425.78", change: "+0.89%", up: true },
  { symbol: "GOOGL", price: "$176.90", change: "-0.45%", up: false },
  { symbol: "AMZN", price: "$198.23", change: "+1.56%", up: true },
  { symbol: "BTC", price: "$72,451", change: "+3.21%", up: true },
  { symbol: "ETH", price: "$3,892", change: "-0.78%", up: false },
  { symbol: "RELIANCE", price: "$2,845", change: "+1.12%", up: true },
  { symbol: "TCS", price: "$3,921", change: "+0.34%", up: true },
];

const floatingMetrics = [
  { label: "AI Accuracy", value: "94.7%", icon: Brain, color: "#00E5FF" },
  { label: "Risk Prediction", value: "92.3%", icon: Shield, color: "#00FF9C" },
  { label: "Portfolio Alpha", value: "+18.4%", icon: TrendingUp, color: "#FFC857" },
  { label: "Markets Tracked", value: "156", icon: BarChart3, color: "#818CF8" },
];

export function HeroSection() {
  return (
    <section className="relative min-h-screen flex items-center overflow-hidden pt-20">
      <div className="absolute inset-0 bg-grid opacity-30 pointer-events-none" />
      <div className="absolute inset-0 bg-gradient-to-b from-[#00E5FF]/[0.03] via-transparent to-[#050816] pointer-events-none" />
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-[#00E5FF]/[0.03] rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-[#00FF9C]/[0.03] rounded-full blur-3xl pointer-events-none" />

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div className="grid lg:grid-cols-2 gap-12 lg:gap-20 items-center">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-[#00E5FF]/20 bg-[#00E5FF]/5 mb-6">
              <div className="w-1.5 h-1.5 rounded-full bg-[#00E5FF] animate-pulse" />
              <span className="text-xs font-semibold text-[#00E5FF] tracking-wider">AI-POWERED HEDGE FUND TERMINAL</span>
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black text-white leading-[1.1] tracking-tight mb-6">
              AI-Powered{" "}
              <span className="bg-gradient-to-r from-[#00E5FF] to-[#00FF9C] bg-clip-text text-transparent">
                Wealth Intelligence
              </span>
            </h1>

            <p className="text-lg text-[#64748B] leading-relaxed mb-8 max-w-lg">
              Institutional-grade market intelligence powered by artificial intelligence. 
              Make smarter investment decisions with real-time risk analysis, predictive analytics, 
              and portfolio optimization.
            </p>

            <div className="flex flex-wrap gap-4">
              <Link
                href="/register"
                className="group inline-flex items-center gap-2 px-6 py-3.5 text-sm font-bold text-[#050816] bg-gradient-to-r from-[#00E5FF] to-[#00FF9C] rounded-xl hover:shadow-[0_0_30px_rgba(0,229,255,0.3)] transition-all"
              >
                Get Started Free
                <ArrowRight size={16} className="group-hover:translate-x-0.5 transition-transform" />
              </Link>
              <Link
                href="/login"
                className="inline-flex items-center gap-2 px-6 py-3.5 text-sm font-semibold text-white border border-[#1E293B] rounded-xl hover:border-[#00E5FF]/30 hover:bg-[#00E5FF]/5 transition-all"
              >
                <Play size={16} />
                Sign In
              </Link>
            </div>

            <div className="flex items-center gap-6 mt-8 pt-8 border-t border-[#1E293B]">
              <div className="flex -space-x-2">
                {[1, 2, 3, 4].map((i) => (
                  <div
                    key={i}
                    className="w-8 h-8 rounded-full border-2 border-[#050816] bg-gradient-to-br from-[#00E5FF] to-[#00FF9C] flex items-center justify-center"
                  >
                    <span className="text-[10px] font-bold text-[#050816]">T{i}</span>
                  </div>
                ))}
              </div>
              <p className="text-xs text-[#64748B]">
                <span className="text-white font-semibold">2,400+</span> investors already on board
              </p>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.8, delay: 0.2 }}
            className="relative"
          >
            <div className="relative rounded-2xl border border-[#1E293B] bg-[#0B1120]/80 backdrop-blur-xl overflow-hidden shadow-2xl shadow-[#00E5FF]/5">
              <div className="p-4 border-b border-[#1E293B] flex items-center gap-2">
                <div className="flex gap-1.5">
                  <div className="w-2.5 h-2.5 rounded-full bg-[#FF4D4D]" />
                  <div className="w-2.5 h-2.5 rounded-full bg-[#FFC857]" />
                  <div className="w-2.5 h-2.5 rounded-full bg-[#00FF9C]" />
                </div>
                <span className="text-xs text-[#475569] font-mono ml-2">TrustWealth AI Terminal — Dashboard</span>
              </div>
              <div className="p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-[10px] text-[#475569] font-mono">PORTFOLIO VALUE</p>
                    <p className="text-2xl font-black text-white">$1,284,500</p>
                    <p className="text-xs text-[#00FF9C] font-semibold">+12.4% this quarter</p>
                  </div>
                  <div className="w-16 h-16 rounded-xl bg-gradient-to-br from-[#00E5FF]/10 to-[#00FF9C]/10 border border-[#00E5FF]/20 flex items-center justify-center">
                    <TrendingUp size={28} className="text-[#00FF9C]" />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  {[
                    { label: "AI Confidence", value: "87%", color: "#00E5FF" },
                    { label: "Risk Score", value: "23", color: "#00FF9C" },
                    { label: "Alpha", value: "+14.2%", color: "#818CF8" },
                    { label: "Sharpe", value: "2.4", color: "#FFC857" },
                  ].map((metric) => (
                    <div key={metric.label} className="rounded-xl bg-[#050816] border border-[#1E293B] p-3">
                      <p className="text-[10px] text-[#475569] font-mono">{metric.label}</p>
                      <p className="text-lg font-bold text-white" style={{ color: metric.color }}>{metric.value}</p>
                    </div>
                  ))}
                </div>

                <div className="h-20 rounded-xl bg-[#050816] border border-[#1E293B] overflow-hidden relative">
                  <div className="absolute inset-0 flex items-end p-3">
                    <div className="flex items-end gap-1.5 w-full h-full">
                      {[40, 65, 45, 80, 55, 90, 70, 85, 60, 75, 50, 95, 65, 80, 55].map((h, i) => (
                        <div
                          key={i}
                          className="flex-1 rounded-t-sm bg-gradient-to-t from-[#00E5FF] to-[#00FF9C] opacity-80"
                          style={{ height: `${h}%` }}
                        />
                      ))}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-4 text-[10px] font-mono text-[#475569]">
                  <div className="flex items-center gap-1.5">
                    <div className="w-2 h-2 rounded-full bg-[#00FF9C]" />
                    <span>Live</span>
                  </div>
                  <span>Last updated: just now</span>
                </div>
              </div>
            </div>

            <div className="absolute -top-4 -right-4 w-20 h-20 bg-[#00E5FF]/[0.04] rounded-full blur-2xl pointer-events-none" />
            <div className="absolute -bottom-4 -left-4 w-20 h-20 bg-[#00FF9C]/[0.04] rounded-full blur-2xl pointer-events-none" />
          </motion.div>
        </div>
      </div>

      <div className="absolute bottom-0 left-0 right-0 border-t border-[#1E293B] bg-[#050816]/50 backdrop-blur-sm">
        <div className="overflow-hidden py-3">
          <div className="flex animate-ticker whitespace-nowrap">
            {[...tickerItems, ...tickerItems].map((item, i) => (
              <div key={i} className="flex items-center gap-3 mx-6">
                <span className="text-sm font-bold text-white">{item.symbol}</span>
                <span className="text-sm font-mono text-white">{item.price}</span>
                <span className={`text-xs font-semibold ${item.up ? "text-[#00FF9C]" : "text-[#FF4D4D]"}`}>
                  {item.change}
                </span>
                <span className="text-[#1E293B]">|</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
