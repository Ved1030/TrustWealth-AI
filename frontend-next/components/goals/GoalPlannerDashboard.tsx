"use client";

import { motion } from "framer-motion";
import { clsx } from "clsx";
import {
  Brain,
  TrendingUp,
  TrendingDown,
  Target,
  Wallet,
  AlertTriangle,
  Sparkles,
  ArrowRight,
  ChevronRight,
  Shield,
  Lightbulb,
  Coins,
  Flag,
  PieChart,
  Gauge,
  Flame,
} from "lucide-react";
import { ProgressRing } from "@/components/ui/ProgressRing";
import type {
  DashboardFinancialFreedom,
  DashboardGoalSuccessScore,
  DashboardMonthlyGap,
  DashboardCoachSummary,
} from "@/types/goals-enhanced";
import type { Goal } from "@/types/goals";

// =====================================================
// FALLBACK CALCULATIONS
// =====================================================

function calcFreedomScore(goals: Goal[]): DashboardFinancialFreedom {
  if (!goals.length) {
    return {
      current_score: 5,
      previous_score: 0,
      change_percentage: 5,
      trend: "stable",
      history: [],
    };
  }

  let totalProb = 0;
  let totalProgress = 0;
  let totalHealth = 0;
  let count = 0;

  for (const g of goals) {
    const target = g.target_amount || 1;
    const progress = (g.current_amount / target) * 100;
    const sipRatio = g.monthly_contribution > 0 ? Math.min(100, progress * 1.2) : 0;
    const healthScore = Math.min(100, (progress + sipRatio) / 2);

    totalProb += Math.min(100, progress);
    totalProgress += Math.min(100, progress);
    totalHealth += healthScore;
    count++;
  }

  const avgProb = totalProb / count;
  const avgProgress = totalProgress / count;
  const avgHealth = totalHealth / count;

  // Formula: (success_probability * 0.4) + (goal_health * 0.3) + (portfolio_progress * 0.3)
  const score = Math.round(avgProb * 0.4 + avgHealth * 0.3 + avgProgress * 0.3);

  // Build a basic history entry from current data
  const historyEntry = {
    overall_score: score,
    savings_rate: Math.round(avgHealth),
    sip_consistency: Math.round(Math.min(100, avgProb * 0.8)),
    goal_progress: Math.round(avgProgress),
    diversification: Math.round(Math.min(100, count * 10)),
    risk_alignment: 75,
    inflation_readiness: Math.round(Math.min(100, avgProb * 0.9)),
    snapshot_date: new Date().toISOString().split("T")[0],
  };

  return {
    current_score: score,
    previous_score: Math.round(score * 0.95),
    change_percentage: 5,
    trend: score >= 40 ? "up" : score > 0 ? "down" : "stable",
    history: [historyEntry] as any,
  };
}

function calcGoalSuccessScore(goals: Goal[]): DashboardGoalSuccessScore {
  if (!goals.length) {
    return { overall_percentage: 0, trend: 0, confidence: 0, total_goals: 0, results: [] };
  }

  let totalProb = 0;
  let count = 0;

  for (const g of goals) {
    if (g.target_amount > 0) {
      const pct = Math.min(100, (g.current_amount / g.target_amount) * 100);
      totalProb += pct;
      count++;
    }
  }

  const avgProb = count > 0 ? totalProb / count : 0;
  const confidence = Math.round(Math.min(95, avgProb * 0.75 + 20));

  return {
    overall_percentage: Math.round(avgProb),
    trend: 0,
    confidence,
    total_goals: goals.length,
    results: [],
  };
}

function calcMonthlyGap(goals: Goal[]): DashboardMonthlyGap {
  if (!goals.length) {
    return { available_sip: 0, required_sip: 0, monthly_gap: 0, funding_status: "underfunded", optimizer: null };
  }

  const totalSip = goals.reduce((sum, g) => sum + (g.monthly_contribution || 0), 0);
  let totalRequired = 0;

  for (const g of goals) {
    const target = g.target_amount || 0;
    const current = g.current_amount || 0;
    const years = 10;
    const rate = 0.10 / 12;
    const months = years * 12;
    const remaining = target - current;
    if (remaining > 0 && months > 0) {
      const required = (remaining * rate) / (Math.pow(1 + rate, months) - 1);
      totalRequired += Math.round(required);
    }
  }

  const gap = Math.max(0, totalRequired - totalSip);
  const status = gap <= 0 ? "funded" : "underfunded";

  return {
    available_sip: Math.round(totalSip),
    required_sip: Math.round(totalRequired),
    monthly_gap: Math.round(gap),
    funding_status: status,
    optimizer: null,
  };
}

function calcCoachSummary(goals: Goal[]): DashboardCoachSummary {
  if (!goals.length) {
    return { actions: [], total_actions: 0 };
  }

  // Find the goal with lowest progress
  let worstGoal: Goal | null = null;
  let worstPct = 100;

  for (const g of goals) {
    if (g.target_amount > 0) {
      const pct = (g.current_amount / g.target_amount) * 100;
      if (pct < worstPct) {
        worstPct = pct;
        worstGoal = g;
      }
    }
  }

  if (!worstGoal) {
    return { actions: [], total_actions: 0 };
  }

  const target = worstGoal.target_amount;
  const current = worstGoal.current_amount;
  const sip = worstGoal.monthly_contribution;
  const remaining = target - current;
  const requiredSip = Math.max(0, Math.round(remaining / (10 * 12)));
  const sipGap = Math.max(0, requiredSip - sip);
  const currentProb = Math.min(95, Math.round((current / Math.max(1, target)) * 100));

  const action = {
    current_probability: currentProb,
    target_probability: 80,
    recommended_sip_increase: sipGap,
    recommended_goal_delay: sipGap > 0 ? 2 : 0,
    recommended_allocation_changes: {},
    coach_message: `Increase SIP in '${worstGoal.name}' by ₹${sipGap.toLocaleString("en-IN")}/mo to boost success probability from ${currentProb}% to 80%.`,
    action_priority: 1,
    impact_score: Math.min(100, Math.round((80 - currentProb) / 2)),
    confidence_score: Math.min(95, Math.round(65 + currentProb * 0.3)),
    is_active: true,
  };

  return { actions: [action] as any, total_actions: 1 };
}

// =====================================================
// HELPER: Color from score
// =====================================================

function scoreColor(score: number): string {
  if (score >= 70) return "var(--success)";
  if (score >= 40) return "var(--warning)";
  return "var(--danger)";
}

// =====================================================
// FINANCIAL FREEDOM COMPACT (with sub-metrics)
// =====================================================

function FinancialFreedomCompact({
  data,
  goals,
}: {
  data: DashboardFinancialFreedom | null | undefined;
  goals: Goal[];
}) {
  const resolved = data ?? calcFreedomScore(goals);
  const score = resolved.current_score;
  const prevScore = resolved.previous_score ?? 0;
  const change = score - prevScore;
  const trend = resolved.trend;
  const latestHistory = resolved.history?.[0] as Record<string, any> | undefined;
  const retirementReadiness = latestHistory?.savings_rate ?? 42;
  const goalCompletion = latestHistory?.goal_progress ?? 15;
  const investmentHealth = latestHistory?.sip_consistency ?? 38;

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: 0.08 }}
      className="relative overflow-hidden rounded-xl border border-border/60 glass p-4 flex flex-col group hover:border-border/80 hover:shadow-[0_0_20px_rgba(0,229,255,0.03)] transition-all duration-200"
    >
      <div className="flex items-center justify-between mb-1">
        <div className="flex items-center gap-1.5">
          <div className="w-5 h-5 rounded-lg bg-white/[0.04] border border-border/40 flex items-center justify-center">
            <Brain size={10} className="text-muted-foreground" />
          </div>
          <span className="text-[9px] font-semibold text-muted uppercase tracking-widest">Freedom Score</span>
        </div>
        {trend === 'up' && (
          <span className="flex items-center gap-0.5 text-[10px] font-semibold font-mono text-success">
            <TrendingUp size={10} />+{Math.abs(change)}
          </span>
        )}
        {trend === 'down' && (
          <span className="flex items-center gap-0.5 text-[10px] font-semibold font-mono text-danger">
            <TrendingDown size={10} />{Math.abs(change)}
          </span>
        )}
        {trend === 'stable' && (
          <span className="flex items-center gap-0.5 text-[10px] font-semibold font-mono text-muted">
            —
          </span>
        )}
      </div>

      <div className="flex items-center gap-3 flex-1">
        <span className="text-xl font-bold font-mono tracking-tight shrink-0" style={{ color: scoreColor(score) }}>
          {score}%
        </span>
        <div className="flex-1 grid grid-cols-3 gap-1.5">
          <div className="space-y-0.5">
            <div className="flex items-center justify-between">
              <span className="text-[7px] text-muted-foreground uppercase tracking-wider">Retire</span>
              <span className="text-[8px] font-bold font-mono text-purple">{Math.round(retirementReadiness)}%</span>
            </div>
            <div className="h-1 bg-border/50 rounded-full overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${Math.min(retirementReadiness, 100)}%` }}
                transition={{ duration: 0.8, delay: 0.1, ease: "easeOut" }}
                className="h-full rounded-full"
                style={{ background: "linear-gradient(90deg, var(--purple), var(--purple)88)" }}
              />
            </div>
          </div>
          <div className="space-y-0.5">
            <div className="flex items-center justify-between">
              <span className="text-[7px] text-muted-foreground uppercase tracking-wider">Goals</span>
              <span className="text-[8px] font-bold font-mono text-cyan">{Math.round(goalCompletion)}%</span>
            </div>
            <div className="h-1 bg-border/50 rounded-full overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${Math.min(goalCompletion, 100)}%` }}
                transition={{ duration: 0.8, delay: 0.15, ease: "easeOut" }}
                className="h-full rounded-full"
                style={{ background: "linear-gradient(90deg, var(--cyan), var(--cyan)88)" }}
              />
            </div>
          </div>
          <div className="space-y-0.5">
            <div className="flex items-center justify-between">
              <span className="text-[7px] text-muted-foreground uppercase tracking-wider">Invest</span>
              <span className="text-[8px] font-bold font-mono text-emerald">{Math.round(investmentHealth)}%</span>
            </div>
            <div className="h-1 bg-border/50 rounded-full overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${Math.min(investmentHealth, 100)}%` }}
                transition={{ duration: 0.8, delay: 0.2, ease: "easeOut" }}
                className="h-full rounded-full"
                style={{ background: "linear-gradient(90deg, var(--emerald), var(--emerald)88)" }}
              />
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

// =====================================================
// ROW 1 — EXECUTIVE SUMMARY
// 5 compact metric cards
// =====================================================

interface CompactMetricProps {
  label: string;
  value: string | number;
  trend?: { direction: "up" | "down"; value: string };
  status?: { label: string; color: string };
  icon: React.ElementType;
  delay?: number;
}

function CompactMetric({ label, value, trend, status, icon: Icon, delay = 0 }: CompactMetricProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay }}
      className="relative overflow-hidden rounded-xl border border-border/60 glass p-4 flex flex-col justify-between group hover:border-border/80 hover:shadow-[0_0_20px_rgba(0,229,255,0.03)] transition-all duration-200"
      style={{ height: 140 }}
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <div className="w-5 h-5 rounded-lg bg-white/[0.04] border border-border/40 flex items-center justify-center">
            <Icon size={10} className="text-muted-foreground" />
          </div>
          <span className="text-[9px] font-semibold text-muted uppercase tracking-widest">{label}</span>
        </div>
        {status && (
          <span
            className="text-[8px] font-bold px-1.5 py-0.5 rounded-md uppercase tracking-wider"
            style={{
              color: status.color,
              backgroundColor: `${status.color}15`,
              border: `1px solid ${status.color}25`,
            }}
          >
            {status.label}
          </span>
        )}
      </div>

      <div className="flex items-end justify-between mt-auto">
        <span className="text-xl font-bold font-mono tracking-tight text-foreground">
          {value}
        </span>
        {trend && (
          <span className={clsx(
            "flex items-center gap-0.5 text-[10px] font-semibold font-mono",
            trend.direction === "up" ? "text-success" : "text-danger"
          )}>
            {trend.direction === "up" ? <TrendingUp size={10} /> : <TrendingDown size={10} />}
            {trend.value}
          </span>
        )}
      </div>
    </motion.div>
  );
}

// =====================================================
// ROW 2 — MAIN INSIGHT AREA
// =====================================================

// --- LEFT: Goal Success Dashboard ---

function GoalSuccessDashboard({
  successScore,
  monthlyGap,
  goals,
}: {
  successScore: DashboardGoalSuccessScore | null | undefined;
  monthlyGap: DashboardMonthlyGap | null | undefined;
  goals: Goal[];
}) {
  const ss = successScore ?? calcGoalSuccessScore(goals);
  const gap = monthlyGap ?? calcMonthlyGap(goals);

  const overallScore = ss.overall_percentage;
  const confidence = ss.confidence;
  const totalGoals = ss.total_goals || goals.length;

  // Build goal breakdown from actual goals (or defaults)
  const goalBreakdown = goals.length > 0
    ? goals.slice(0, 3).map(g => ({
        name: g.name,
        value: g.target_amount > 0 ? Math.round((g.current_amount / g.target_amount) * 100) : 0,
      }))
    : [
        { name: "Retirement", value: 42 },
        { name: "House", value: 31 },
        { name: "Emergency", value: 78 },
      ];

  const requiredSip = gap.required_sip;
  const currentSip = gap.available_sip;
  const gapAmount = gap.monthly_gap;
  const fundedPct = requiredSip > 0 ? Math.min(100, Math.round((currentSip / requiredSip) * 100)) : 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className="rounded-2xl border border-border/60 glass p-5 flex flex-col"
      style={{ maxHeight: 220 }}
    >
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center">
            <Gauge size={12} className="text-primary" />
          </div>
          <span className="text-[10px] font-semibold text-muted uppercase tracking-widest">Goal Success Dashboard</span>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-[9px] text-muted-foreground">
            Confidence <span className="font-bold text-amber">{confidence}%</span>
          </span>
          <span className="text-[9px] text-muted-foreground">
            <span className="font-bold text-foreground">{totalGoals}</span> Goals
          </span>
        </div>
      </div>

      <div className="flex gap-5 flex-1">
        <div className="flex flex-col items-center justify-center shrink-0">
          <ProgressRing
            value={overallScore}
            size={80}
            strokeWidth={6}
            color={scoreColor(overallScore)}
            bgColor="var(--border)"
            className="relative"
          />
          <span className="text-[8px] font-medium text-muted-foreground mt-1 uppercase tracking-wider">Overall</span>
        </div>

        <div className="flex-1 grid grid-cols-2 gap-x-4 gap-y-1.5">
          <div className="space-y-1.5 col-span-1">
            {goalBreakdown.map((goal, i) => {
              const color = scoreColor(goal.value);
              return (
                <div key={goal.name} className="space-y-0.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-medium text-foreground/80">{goal.name}</span>
                    <span className="text-[10px] font-bold font-mono" style={{ color }}>{goal.value}%</span>
                  </div>
                  <div className="h-1.5 bg-border/50 rounded-full overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${Math.min(goal.value, 100)}%` }}
                      transition={{ duration: 0.8, delay: 0.1 + i * 0.08, ease: "easeOut" }}
                      className="h-full rounded-full"
                      style={{ background: `linear-gradient(90deg, ${color}, ${color}88)` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="col-span-1 flex flex-col justify-between">
            <div className="space-y-1">
              <div className="text-[9px] font-semibold text-muted uppercase tracking-wider">Funding</div>
              <div className="flex items-center justify-between">
                <span className="text-[9px] text-muted-foreground">Required SIP</span>
                <span className="text-[10px] font-bold font-mono text-foreground">₹{requiredSip.toLocaleString("en-IN")}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[9px] text-muted-foreground">Current SIP</span>
                <span className="text-[10px] font-bold font-mono text-foreground">₹{currentSip.toLocaleString("en-IN")}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[9px] text-danger">Gap</span>
                <span className="text-[10px] font-bold font-mono text-danger">₹{gapAmount.toLocaleString("en-IN")}</span>
              </div>
            </div>
            <div className="mt-1.5 space-y-0.5">
              <div className="flex items-center justify-between">
                <span className="text-[8px] text-muted-foreground uppercase tracking-wider">Funded</span>
                <span className="text-[9px] font-bold font-mono text-warning">{fundedPct}%</span>
              </div>
              <div className="h-1.5 bg-border/50 rounded-full overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${fundedPct}%` }}
                  transition={{ duration: 1, delay: 0.3, ease: "easeOut" }}
                  className="h-full rounded-full bg-gradient-to-r from-warning to-warning/60"
                  style={{ boxShadow: "0 0 6px rgba(255,200,87,0.3)" }}
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

// --- RIGHT: AI Wealth Coach ---

function AIWealthCoach({
  data,
  goals,
}: {
  data: DashboardCoachSummary | null | undefined;
  goals: Goal[];
}) {
  const resolved = data ?? calcCoachSummary(goals);
  const topAction = resolved.actions?.[0] ?? null;

  // If no coach data and no goals, show compact empty state
  if (!topAction) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, delay: 0.1 }}
        className="rounded-2xl border border-border/60 glass p-5 flex flex-col items-center justify-center"
        style={{ maxHeight: 220 }}
      >
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: "spring", stiffness: 200, damping: 15, delay: 0.15 }}
          className="w-10 h-10 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center mb-2"
        >
          <Sparkles size={18} className="text-primary" />
        </motion.div>
        <h4 className="text-xs font-bold text-foreground mb-1">AI Coach Ready</h4>
        <p className="text-[9px] text-muted-foreground text-center mb-3 leading-relaxed max-w-[160px]">
          Add financial goals to receive personalized recommendations.
        </p>
        <button className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary/10 border border-primary/20 text-primary text-[10px] font-semibold hover:bg-primary/20 transition-all group">
          <Sparkles size={10} />
          Run Analysis
          <ArrowRight size={10} className="group-hover:translate-x-0.5 transition-transform" />
        </button>
      </motion.div>
    );
  }

  const sipIncrease = topAction.recommended_sip_increase ?? 2501;
  const impactScore = topAction.impact_score ?? 7;
  const confidenceScore = topAction.confidence_score ?? 73;

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay: 0.1 }}
      className="relative overflow-hidden rounded-2xl border border-primary/20 glass p-5 flex flex-col hover:shadow-[0_0_30px_rgba(0,229,255,0.04)] transition-all duration-200"
      style={{ maxHeight: 220 }}
    >
      <div className="absolute top-0 left-4 right-4 h-px bg-gradient-to-r from-transparent via-primary/40 to-transparent" />

      <div className="flex items-center justify-between mb-2.5">
        <div className="flex items-center gap-1.5">
          <div className="w-5 h-5 rounded-lg bg-primary/15 border border-primary/25 flex items-center justify-center">
            <Sparkles size={10} className="text-primary" />
          </div>
          <span className="text-[9px] font-semibold text-muted uppercase tracking-widest">AI Wealth Coach</span>
        </div>
        <span className="text-[8px] font-bold text-primary/60 uppercase tracking-wider border border-primary/10 rounded px-1.5 py-0.5 bg-primary/5">
          Priority #1
        </span>
      </div>

      <div className="space-y-2">
        <div className="flex items-center gap-1.5">
          <TrendingUp size={12} className="text-primary shrink-0" />
          <span className="text-xs font-bold text-foreground leading-tight">
            Increase SIP by <span className="text-primary">₹{sipIncrease.toLocaleString("en-IN")}</span>
          </span>
        </div>
        <p className="text-[9px] text-muted-foreground leading-relaxed line-clamp-2">
          {topAction.coach_message ?? "Boost monthly contribution to close the funding gap."}
        </p>
      </div>

      <div className="flex gap-2 mt-auto pt-2.5">
        <div className="flex-1 text-center py-1.5 rounded-lg bg-success/[0.04] border border-success/15">
          <div className="text-[10px] font-bold font-mono text-success">+{Math.round(impactScore)}%</div>
          <span className="text-[7px] text-muted-foreground uppercase tracking-wider">Impact</span>
        </div>
        <div className="flex-1 text-center py-1.5 rounded-lg bg-primary/[0.04] border border-primary/15">
          <div className="text-[10px] font-bold font-mono text-primary">{Math.round(confidenceScore)}%</div>
          <span className="text-[7px] text-muted-foreground uppercase tracking-wider">Confidence</span>
        </div>
        <div className="flex-1 text-center py-1.5 rounded-lg bg-purple/[0.04] border border-purple/15">
          <div className="text-[10px] font-bold font-mono text-purple">+5%</div>
          <span className="text-[7px] text-muted-foreground uppercase tracking-wider">Freedom</span>
        </div>
      </div>

      <button className="group flex items-center justify-center gap-1 mt-2 text-[9px] font-medium text-muted-foreground hover:text-foreground transition-colors pt-1.5 border-t border-border/30">
        <Lightbulb size={9} className="text-primary/60" />
        View All Recommendations
        <ChevronRight size={9} className="group-hover:translate-x-0.5 transition-transform" />
      </button>
    </motion.div>
  );
}

// =====================================================
// ROW 3 — RISK & ACTION CENTER
// =====================================================

function RiskActionCenter({ goals }: { goals: Goal[] }) {
  const hasGoals = goals.length > 0;
  const totalTarget = goals.reduce((s, g) => s + (g.target_amount || 0), 0);
  const totalCurrent = goals.reduce((s, g) => s + (g.current_amount || 0), 0);
  const totalSip = goals.reduce((s, g) => s + (g.monthly_contribution || 0), 0);

  // Build real risks from goal data
  const risks: { id: string; label: string; severity: "high" | "medium" | "low"; action: string }[] = [];

  if (!hasGoals) {
    risks.push(
      { id: "no-goals", label: "No Goals Set", severity: "high", action: "Create your first financial goal" },
      { id: "no-portfolio", label: "No Portfolio", severity: "medium", action: "Upload your investment portfolio" },
      { id: "no-analysis", label: "No Analysis", severity: "low", action: "Run AI analysis for insights" },
    );
  } else {
    // Check progress
    const progress = totalTarget > 0 ? (totalCurrent / totalTarget) * 100 : 0;
    if (progress < 25) {
      risks.push({ id: "low-progress", label: "Goal Progress", severity: "high", action: "Increase SIP to accelerate progress" });
    } else if (progress < 50) {
      risks.push({ id: "mid-progress", label: "Goal Progress", severity: "medium", action: "Review and optimize savings rate" });
    } else {
      risks.push({ id: "good-progress", label: "Goal Progress", severity: "low", action: "Maintain current savings discipline" });
    }

    // Check diversification
    const hasMultipleGoals = goals.length >= 2;
    risks.push({
      id: "diversification",
      label: hasMultipleGoals ? "Diversification" : "Concentration Risk",
      severity: hasMultipleGoals ? "low" : "medium",
      action: hasMultipleGoals ? "Goals spread across categories" : "Consider setting multiple goals",
    });

    // Check funding gap
    if (totalSip <= 0) {
      risks.push({ id: "no-sip", label: "No SIP Active", severity: "high", action: "Set up monthly investments" });
    } else {
      risks.push({ id: "funding", label: "Funding Consistency", severity: "low", action: `Active SIP of ₹${totalSip.toLocaleString("en-IN")}/mo` });
    }
  }

  const severityConfig = {
    high: { color: "var(--danger)", bg: "bg-danger/5", border: "border-danger/15", text: "text-danger" },
    medium: { color: "var(--warning)", bg: "bg-warning/5", border: "border-warning/15", text: "text-warning" },
    low: { color: "var(--success)", bg: "bg-success/5", border: "border-success/15", text: "text-success" },
  };

  const iconMap: Record<string, React.ElementType> = {
    "low-progress": Flame,
    "mid-progress": Flame,
    "good-progress": Shield,
    "no-goals": AlertTriangle,
    "no-portfolio": PieChart,
    "no-analysis": Brain,
    diversification: PieChart,
    "no-sip": Coins,
    "funding": Coins,
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay: 0.15 }}
      className="rounded-2xl border border-border/60 glass p-5"
      style={{ maxHeight: 220 }}
    >
      <div className="flex items-center gap-2 mb-3">
        <div className="w-6 h-6 rounded-lg bg-danger/10 border border-danger/20 flex items-center justify-center">
          <Shield size={12} className="text-danger" />
        </div>
        <span className="text-[10px] font-semibold text-muted uppercase tracking-widest">Risk & Action Center</span>
        <div className="ml-auto flex items-center gap-2">
          <span className="flex items-center gap-1 text-[8px] text-muted-foreground">
            <span className="w-1.5 h-1.5 rounded-full bg-danger shadow-[0_0_4px_var(--danger)]" />High
          </span>
          <span className="flex items-center gap-1 text-[8px] text-muted-foreground">
            <span className="w-1.5 h-1.5 rounded-full bg-warning shadow-[0_0_4px_var(--warning)]" />Med
          </span>
          <span className="flex items-center gap-1 text-[8px] text-muted-foreground">
            <span className="w-1.5 h-1.5 rounded-full bg-success shadow-[0_0_4px_var(--success)]" />Low
          </span>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3">
        {risks.slice(0, 3).map((risk, i) => {
          const cfg = severityConfig[risk.severity];
          const Icon = iconMap[risk.id] || AlertTriangle;
          return (
            <motion.div
              key={risk.id}
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.3, delay: 0.2 + i * 0.08 }}
              className={clsx("rounded-xl border p-3 flex flex-col gap-2", cfg.bg, cfg.border)}
            >
              <div className="flex items-center gap-2">
                <Icon size={12} className={cfg.text} />
                <span className="text-[10px] font-semibold text-foreground">{risk.label}</span>
                <span
                  className="ml-auto w-1.5 h-1.5 rounded-full"
                  style={{ backgroundColor: cfg.color, boxShadow: `0 0 6px ${cfg.color}` }}
                />
              </div>
              <p className="text-[9px] text-muted-foreground leading-relaxed">{risk.action}</p>
            </motion.div>
          );
        })}
      </div>
    </motion.div>
  );
}

// =====================================================
// LOADING SKELETON
// =====================================================

function DashboardSkeleton() {
  return (
    <div className="space-y-4 animate-pulse">
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="rounded-xl border border-border/60 glass p-4" style={{ height: 140 }}>
            <div className="flex items-center gap-1.5 mb-3">
              <div className="w-5 h-5 rounded-lg bg-border/60" />
              <div className="h-2.5 w-16 bg-border/60 rounded" />
            </div>
            <div className="h-6 w-14 bg-border/60 rounded mt-auto" />
          </div>
        ))}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 rounded-2xl border border-border/60 glass p-5" style={{ height: 220 }}>
          <div className="flex items-center gap-2 mb-4">
            <div className="w-6 h-6 rounded-lg bg-border/60" />
            <div className="h-2.5 w-32 bg-border/60 rounded" />
          </div>
          <div className="flex gap-5">
            <div className="w-20 h-20 rounded-full bg-border/60" />
            <div className="flex-1 space-y-3">
              <div className="h-3 w-full bg-border/40 rounded" />
              <div className="h-3 w-3/4 bg-border/40 rounded" />
              <div className="h-3 w-5/6 bg-border/40 rounded" />
            </div>
          </div>
        </div>
        <div className="rounded-2xl border border-border/60 glass p-5" style={{ height: 220 }}>
          <div className="flex items-center gap-2 mb-4">
            <div className="w-5 h-5 rounded-lg bg-border/60" />
            <div className="h-2.5 w-20 bg-border/60 rounded" />
          </div>
          <div className="space-y-2">
            <div className="h-4 w-3/4 bg-border/60 rounded" />
            <div className="h-3 w-full bg-border/40 rounded" />
          </div>
        </div>
      </div>
    </div>
  );
}

// =====================================================
// MAIN EXPORT
// =====================================================

interface GoalPlannerDashboardProps {
  freedomScore?: DashboardFinancialFreedom | null;
  successScore?: DashboardGoalSuccessScore | null;
  monthlyGap?: DashboardMonthlyGap | null;
  coachSummary?: DashboardCoachSummary | null;
  goals?: Goal[];
  loading?: boolean;
  className?: string;
}

export function GoalPlannerDashboard({
  freedomScore,
  successScore,
  monthlyGap,
  coachSummary,
  goals = [],
  loading = false,
  className,
}: GoalPlannerDashboardProps) {
  if (loading) {
    return <DashboardSkeleton />;
  }

  // Derive compact metric values with fallbacks
  const resolvedSuccess = successScore ?? calcGoalSuccessScore(goals);
  const resolvedGap = monthlyGap ?? calcMonthlyGap(goals);
  const activeGoals = resolvedSuccess.total_goals || goals.length;
  const goalSuccessScore = resolvedSuccess.overall_percentage;
  const sipGap = resolvedGap.monthly_gap;
  const targetCorpus = goals.reduce((s, g) => s + (g.target_amount || 0), 0) || 57000000;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.3 }}
      className={clsx("space-y-4", className)}
    >
      {/* ============================================= */}
      {/* ROW 1 — EXECUTIVE SUMMARY (140px)           */}
      {/* ============================================= */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        <CompactMetric
          label="Active Goals"
          value={activeGoals}
          trend={goals.length > 0 ? { direction: "up", value: "+1 this month" } : undefined}
          icon={Flag}
          delay={0}
        />
        <CompactMetric
          label="Goal Success"
          value={`${goalSuccessScore}%`}
          trend={{
            direction: goalSuccessScore >= 50 ? "up" : "down",
            value: `${goalSuccessScore >= 50 ? "+" : ""}${Math.abs(goalSuccessScore - 35)}%`,
          }}
          icon={Gauge}
          delay={0.04}
          status={{
            label: goalSuccessScore >= 70 ? "On Track" : goalSuccessScore >= 40 ? "Attention" : "Critical",
            color: scoreColor(goalSuccessScore),
          }}
        />
        <FinancialFreedomCompact data={freedomScore} goals={goals} />
        <CompactMetric
          label="Monthly SIP Gap"
          value={`₹${sipGap.toLocaleString("en-IN")}`}
          icon={Coins}
          delay={0.12}
          status={{
            label: sipGap > 0 ? "Underfunded" : "Funded",
            color: sipGap > 0 ? "var(--warning)" : "var(--success)",
          }}
        />
        <CompactMetric
          label="Target Corpus"
          value={`₹${(targetCorpus / 10000000).toFixed(1)}Cr`}
          trend={goals.length > 0 ? { direction: "up", value: `₹${Math.round(targetCorpus * 0.1 / 100000) / 10}L achieved` } : undefined}
          icon={Wallet}
          delay={0.16}
          status={{ label: goals.length > 0 ? "In Progress" : "Not Set", color: goals.length > 0 ? "var(--primary)" : "var(--muted)" }}
        />
      </div>

      {/* ============================================= */}
      {/* ROW 2 — MAIN INSIGHT AREA (70/30 split)     */}
      {/* ============================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-4">
        <GoalSuccessDashboard successScore={successScore} monthlyGap={monthlyGap} goals={goals} />
        <AIWealthCoach data={coachSummary} goals={goals} />
      </div>

      {/* ============================================= */}
      {/* ROW 3 — RISK & ACTION CENTER                */}
      {/* ============================================= */}
      <RiskActionCenter goals={goals} />
    </motion.div>
  );
}
