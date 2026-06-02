"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { Lock, ArrowRight, Brain, Sparkles } from "lucide-react";

interface LockedPageProps {
  title?: string;
  description?: string;
  feature?: string;
}

const featureDescriptions: Record<string, { title: string; desc: string }> = {
  "/portfolio": {
    title: "Portfolio Analytics",
    desc: "Advanced portfolio tracking with AI-powered allocation analysis, performance attribution, and optimization recommendations.",
  },
  "/portfolio/analytics": {
    title: "Portfolio Analytics",
    desc: "Advanced portfolio tracking with AI-powered allocation analysis, performance attribution, and optimization recommendations.",
  },
  "/risk": {
    title: "Risk Intelligence Center",
    desc: "Real-time portfolio risk monitoring with VaR calculations, drawdown analysis, correlation matrices, and crash prediction.",
  },
  "/trust": {
    title: "Trust Analytics",
    desc: "Institutional-grade trust scoring with ESG evaluation, manipulation detection, and counterparty reliability analysis.",
  },
  "/stress-test": {
    title: "Stress Testing Lab",
    desc: "Simulate market crises, black swan events, and sector shocks to test portfolio resilience under extreme conditions.",
  },
  "/stress-testing": {
    title: "Stress Testing Lab",
    desc: "Simulate market crises, black swan events, and sector shocks to test portfolio resilience under extreme conditions.",
  },
  "/market": {
    title: "Market Intelligence",
    desc: "Comprehensive market analysis with sentiment gauges, sector rotation tracking, anomaly detection, and global news feed.",
  },
  "/goals": {
    title: "Goal Planner",
    desc: "AI-powered financial planning with goal simulation, wealth projections, and milestone tracking for your financial future.",
  },
  "/goal-planner": {
    title: "Goal Planner",
    desc: "AI-powered financial planning with goal simulation, wealth projections, and milestone tracking for your financial future.",
  },
  "/assistant": {
    title: "AI Wealth Copilot",
    desc: "Conversational AI assistant that answers portfolio questions, explains market moves, and suggests personalized strategies.",
  },
  "/settings": {
    title: "Settings & Profile",
    desc: "Manage your account settings, risk preferences, investment profile, and portfolio data.",
  },
  "/doctor": {
    title: "AI Portfolio Doctor",
    desc: "Comprehensive portfolio health diagnosis with risk exposure analysis, diversification scoring, and AI-powered suggestions.",
  },
  "/watchlist": {
    title: "Watchlist",
    desc: "Track your favorite stocks and receive AI-powered signals on price movements, sentiment shifts, and breakout opportunities.",
  },
  "/notifications": {
    title: "Notifications & Alerts",
    desc: "Real-time alerts on portfolio events, market movements, risk thresholds, and AI-generated opportunities.",
  },
};

export function LockedPage({ title, description, feature }: LockedPageProps) {
  const info = feature ? featureDescriptions[feature] : null;

  return (
    <div className="min-h-full flex items-center justify-center p-6 relative">
      <div className="absolute inset-0 bg-grid opacity-10 pointer-events-none" />
      <div className="absolute inset-0 bg-gradient-to-b from-primary/[0.02] to-transparent pointer-events-none" />

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="relative w-full max-w-lg"
      >
        <div className="relative rounded-2xl border border-border bg-card/60 backdrop-blur-xl p-8 lg:p-10 shadow-2xl overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-b from-primary/[0.02] to-transparent pointer-events-none" />
          <div className="absolute -top-20 -right-20 w-40 h-40 bg-primary/[0.03] rounded-full blur-3xl pointer-events-none" />

          <div className="flex justify-center mb-6">
            <div className="relative">
              <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-primary/20 to-success/20 border border-primary/20 flex items-center justify-center">
                <Lock size={36} className="text-primary" />
              </div>
              <div className="absolute -top-1 -right-1">
                <div className="w-6 h-6 rounded-full bg-gradient-to-br from-warning to-danger flex items-center justify-center shadow-lg">
                  <Sparkles size={12} className="text-primary-foreground" />
                </div>
              </div>
            </div>
          </div>

          <div className="text-center mb-8">
            <h2 className="text-2xl font-black text-foreground mb-3">
              {title || info?.title || "Unlock Institutional AI Intelligence"}
            </h2>
            <p className="text-sm text-muted-foreground leading-relaxed">
              {description ||
                info?.desc ||
                "Login to access advanced portfolio analytics, AI risk engines, trust analytics, and stress testing."}
            </p>
          </div>

          <div className="space-y-3">
            <Link href="/login">
              <motion.div
                whileHover={{ scale: 1.01 }}
                whileTap={{ scale: 0.99 }}
                className="w-full h-12 rounded-xl font-bold text-sm text-primary-foreground bg-gradient-to-r from-primary to-success hover:shadow-[0_0_20px_rgba(0,229,255,0.3)] transition-all flex items-center justify-center gap-2"
              >
                <Brain size={16} />
                Sign In to Unlock
                <ArrowRight size={16} />
              </motion.div>
            </Link>

            <Link href="/register">
              <motion.div
                whileHover={{ scale: 1.01 }}
                whileTap={{ scale: 0.99 }}
                className="w-full h-11 rounded-xl font-medium text-sm text-muted-foreground border border-border hover:border-primary/30 hover:text-foreground hover:bg-primary/5 transition-all flex items-center justify-center gap-2"
              >
                Create Free Account
              </motion.div>
            </Link>
          </div>

          <div className="mt-6 pt-6 border-t border-border">
            <div className="grid grid-cols-2 gap-3">
              {[
                { label: "AI Analytics", color: "from-primary to-cyan" },
                { label: "Risk Monitoring", color: "from-success to-emerald" },
                { label: "Stress Testing", color: "from-warning to-amber" },
                { label: "Trust Scoring", color: "from-purple to-pink" },
              ].map((item) => (
                <div
                  key={item.label}
                  className="rounded-xl bg-background/50 border border-border p-3 text-center"
                >
                  <div className={`w-2 h-2 rounded-full bg-gradient-to-r ${item.color} mx-auto mb-1.5`} />
                  <span className="text-[10px] font-semibold text-muted-foreground">{item.label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
