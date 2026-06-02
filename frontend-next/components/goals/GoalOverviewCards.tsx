"use client";

import { motion, type Variants } from "framer-motion";
import { Target, TrendingUp, ShieldCheck, Brain, Wallet, AlertTriangle } from "lucide-react";
import type { GoalOverview } from "@/types/goals";

const containerVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.08 } },
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: "easeOut" as const } },
};

interface OverviewCardProps {
  title: string;
  value: string;
  subtitle?: string;
  icon: typeof Target;
  color: string;
  glow: string;
  progress?: number;
}

function OverviewCard({ title, value, subtitle, icon: Icon, color, glow, progress }: OverviewCardProps) {
  return (
    <motion.div
      variants={itemVariants}
      whileHover={{ y: -3, transition: { duration: 0.2 } }}
      className="group relative overflow-hidden rounded-2xl border border-border glass hover:border-border/80 transition-all duration-300 p-5"
      style={{ boxShadow: `0 0 30px ${glow}` }}
    >
      <div className="absolute inset-0 bg-gradient-to-br from-transparent via-transparent to-[${color}]/5 opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center justify-center w-10 h-10 rounded-xl border border-border/60 bg-white/[0.03] group-hover:border-border/40 transition-all duration-300">
          <Icon size={18} style={{ color }} />
        </div>
      </div>
      <h3 className="text-[11px] font-semibold text-muted uppercase tracking-widest mb-1.5">{title}</h3>
      <div className="text-2xl font-bold text-foreground tracking-tight font-sans">{value}</div>
      {subtitle && (
        <div className="mt-3 pt-3 border-t border-border/50">
          <p className="text-[11px] text-muted font-medium flex items-center gap-1.5">
            <span className="w-1 h-1 rounded-full" style={{ backgroundColor: color }} />
            {subtitle}
          </p>
        </div>
      )}
      {typeof progress === "number" && (
        <div className="mt-3">
          <div className="h-1.5 bg-border rounded-full overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${Math.min(progress, 100)}%` }}
              transition={{ duration: 1.2, ease: "easeOut" }}
              className="h-full rounded-full"
              style={{ background: `linear-gradient(90deg, ${color}, ${color}88)` }}
            />
          </div>
        </div>
      )}
      <div className="absolute top-0 right-0 w-32 h-32 opacity-[0.02] pointer-events-none">
        <div className="absolute top-0 right-0 w-full h-full rounded-full blur-3xl" style={{ backgroundColor: color }} />
      </div>
    </motion.div>
  );
}

export function GoalOverviewCards({ overview }: { overview: GoalOverview }) {
  const riskColor = overview.goalRiskExposure === "low" ? "var(--success)" : overview.goalRiskExposure === "medium" ? "var(--warning)" : "var(--danger)";

  return (
    <motion.div variants={containerVariants} initial="hidden" animate="visible" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
      <OverviewCard
        title="Active Goals"
        value={`${overview.activeGoals}/${overview.totalGoals}`}
        subtitle="Total financial goals"
        icon={Target}
        color="var(--primary)"
        glow="rgba(0,229,255,0.05)"
      />
      <OverviewCard
        title="Future Wealth Target"
        value={`₹${(overview.totalFutureWealthTarget / 10000000).toFixed(1)}Cr`}
        subtitle="Inflation-adjusted target"
        icon={Wallet}
        color="var(--purple)"
        glow="rgba(129,140,248,0.05)"
      />
      <OverviewCard
        title="AI Success Probability"
        value={`${overview.aiSuccessProbability}%`}
        subtitle="Goal achievement confidence"
        icon={ShieldCheck}
        color={overview.aiSuccessProbability >= 70 ? "var(--success)" : overview.aiSuccessProbability >= 40 ? "var(--warning)" : "var(--danger)"}
        glow={overview.aiSuccessProbability >= 70 ? "rgba(0,255,156,0.05)" : overview.aiSuccessProbability >= 40 ? "rgba(255,200,87,0.05)" : "rgba(255,77,77,0.05)"}
        progress={overview.aiSuccessProbability}
      />
      <OverviewCard
        title="Financial Freedom Score"
        value={`${overview.financialFreedomScore}%`}
        subtitle="AI-generated readiness"
        icon={Brain}
        color="var(--cyan)"
        glow="rgba(0,229,255,0.05)"
        progress={overview.financialFreedomScore}
      />
      <OverviewCard
        title="Monthly Investment"
        value={`₹${(overview.monthlyInvestmentRequired / 1000).toFixed(0)}K`}
        subtitle="Total SIP required"
        icon={TrendingUp}
        color="var(--success)"
        glow="rgba(0,255,156,0.05)"
      />
      <OverviewCard
        title="Goal Risk Exposure"
        value={overview.goalRiskExposure.charAt(0).toUpperCase() + overview.goalRiskExposure.slice(1)}
        subtitle="Portfolio risk level"
        icon={AlertTriangle}
        color={riskColor}
        glow={riskColor === "var(--success)" ? "rgba(0,255,156,0.05)" : riskColor === "var(--warning)" ? "rgba(255,200,87,0.05)" : "rgba(255,77,77,0.05)"}
      />
    </motion.div>
  );
}
