"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { clsx } from "clsx";
import {
  ArrowLeft, Target, Wallet, Calendar, Clock,
  Gauge, Lightbulb, AlertTriangle, TrendingUp,
  LineChart, Loader2, AlertCircle, CheckCircle,
  Zap, BarChart3, Info, Flag, Brain, PieChart,
  Activity, Sliders, Heart, Share2, GitBranch,
  Shield, Award, History, Bell, TrendingDown,
  ChevronDown, ExternalLink, X, Edit, RefreshCw,
} from "lucide-react";
import {
  LineChart as RechartsLineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
  PieChart as RechartsPieChart, Pie, Cell,
  BarChart, Bar,
} from "recharts";
import { useAuth } from "@/context/AuthContext";
import { useGoals } from "@/hooks/useGoals";
import { useGoalDetailIntelligence, useGoalData } from "@/hooks/useGoalIntelligence";
import { PageContainer } from "@/components/layout/PageContainer";
import {
  apiGetGoalProjections, apiGetGoalDashboard, apiGetGoalHealthScore,
  apiGetGoalRiskAnalysis, apiGetGoalRoadmap, apiGetGoalInsightsByGoalId,
  apiGetGoalRecommendations,
} from "@/services/goal";
import type {
  GoalDashboardData, GoalProjection, GoalHealthScore,
  GoalRiskItem, RoadmapMilestone, GoalInsight, GoalRecommendation,
} from "@/types/goals";
import { ExplainButton } from "@/components/goals/ExplainButton";
import { ScoreBreakdownPanel } from "@/components/goals/ScoreBreakdownPanel";
import { ImpactSimulator } from "@/components/goals/ImpactSimulator";
import type { GoalHealthHistory } from "@/types/goals-enhanced";
import { fetchGoalHealthHistory } from "@/services/goal-intelligence";
import { WhatIfSimulator } from "@/components/goals/WhatIfSimulator";
import { DependencyGraph } from "@/components/goals/DependencyGraph";
import { LifeEventsPanel } from "@/components/goals/LifeEventsPanel";

function formatIndian(n: number): string {
  if (n == null || isNaN(n)) n = 0;
  return n.toLocaleString("en-IN", { maximumFractionDigits: 0 });
}

function formatCurrency(n: number): string {
  if (n == null || isNaN(n)) n = 0;
  return "₹" + formatIndian(n);
}

function formatCrLakh(n: number): string {
  if (n == null || isNaN(n)) n = 0;
  if (n >= 10000000) return `₹${(n / 10000000).toFixed(2)}Cr`;
  if (n >= 100000) return `₹${(n / 100000).toFixed(2)}L`;
  return formatCurrency(n);
}

function getScoreColor(score: number): string {
  if (score >= 80) return "text-success";
  if (score >= 50) return "text-warning";
  return "text-danger";
}

function getProgressColor(score: number): string {
  if (score >= 80) return "var(--success)";
  if (score >= 50) return "var(--warning)";
  return "var(--danger)";
}

function getProbColor(p: number): string {
  return p >= 70 ? "text-success" : p >= 40 ? "text-warning" : "text-danger";
}

function getProbBg(p: number): string {
  return p >= 70 ? "bg-success/10 border-success/20" : p >= 40 ? "bg-warning/10 border-warning/20" : "bg-danger/10 border-danger/20";
}

function getSeverityConfig(severity: string) {
  switch (severity) {
    case "high": return { color: "text-danger", bg: "bg-danger/5", border: "border-danger/20", icon: AlertCircle };
    case "medium": return { color: "text-warning", bg: "bg-warning/5", border: "border-warning/20", icon: AlertTriangle };
    case "low": return { color: "text-success", bg: "bg-success/5", border: "border-success/20", icon: CheckCircle };
    default: return { color: "text-muted-foreground", bg: "bg-white/5", border: "border-border", icon: Info };
  }
}

function getInsightIcon(type: string) {
  switch (type) {
    case "strength": return { icon: CheckCircle, color: "text-success bg-success/10" };
    case "weakness": return { icon: AlertCircle, color: "text-danger bg-danger/10" };
    case "opportunity": return { icon: Lightbulb, color: "text-cyan bg-cyan/10" };
    case "risk": return { icon: AlertTriangle, color: "text-warning bg-warning/10" };
    case "analysis": return { icon: BarChart3, color: "text-primary bg-primary/10" };
    default: return { icon: Info, color: "text-muted-foreground bg-white/5" };
  }
}

function SimpleGauge({ value, size = 100, label }: { value: number; size?: number; label?: string }) {
  const radius = (size - 16) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.min(100, Math.max(0, value));
  const color = getProgressColor(clamped);
  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="var(--border)" strokeWidth="8" />
        <motion.circle
          cx={size / 2} cy={size / 2} r={radius}
          fill="none" stroke={color} strokeWidth="8" strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: circumference - (clamped / 100) * circumference }}
          transition={{ duration: 1, ease: "easeOut" }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-lg font-bold text-foreground font-mono">{Math.round(clamped)}%</span>
        {label && <span className="text-[9px] text-muted-foreground mt-0.5">{label}</span>}
      </div>
    </div>
  );
}

function LoadingSkeleton() {
  return (
    <PageContainer>
      {[1, 2, 3].map(i => (
        <div key={i} className="rounded-2xl border border-border bg-card/40 p-6 animate-pulse">
          <div className="h-4 w-32 bg-border rounded mb-4" />
          <div className="space-y-2"><div className="h-3 w-full bg-border rounded" /><div className="h-3 w-3/4 bg-border rounded" /></div>
        </div>
      ))}
    </PageContainer>
  );
}

// Section wrapper component
function Section({ title, icon, children, delay = 0, explain }: {
  title: string; icon: React.ReactNode; children: React.ReactNode; delay?: number; explain?: { title: string; sections: { title: string; content: string; icon?: "lightbulb" | "trending" | "alert" | "check" | "chart" }[] };
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay }}
      className="rounded-2xl border border-border glass p-5"
    >
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
          {icon}
          {title}
        </h3>
        {explain && <ExplainButton title={explain.title} sections={explain.sections} />}
      </div>
      {children}
    </motion.div>
  );
}

// =====================================================
// MAIN PAGE
// =====================================================

export default function GoalDetailPage() {
  const { user } = useAuth();
  const userId = String(user?.id || "");
  const params = useParams();
  const router = useRouter();
  const goalId = params?.goalId as string;

  const { goals, loading, error, refresh } = useGoals();
  const goal = goals.find(g => g.id === goalId) || null;

  const {
    probability, scoreBreakdown, aiCoach,
    simulations, stressTests, milestones,
    activityLog, loading: intelLoading, generating,
  } = useGoalDetailIntelligence(goalId, userId);

  const {
    lifeEvents, dependencies, alerts,
    loading: goalDataLoading, addLifeEvent, dismissAlert, optimizer,
  } = useGoalData(userId);

  const [dashboard, setDashboard] = useState<GoalDashboardData | null>(null);
  const [projections, setProjections] = useState<GoalProjection[]>([]);
  const [healthScore, setHealthScore] = useState<GoalHealthScore | null>(null);
  const [healthHistory, setHealthHistory] = useState<GoalHealthHistory[]>([]);
  const [riskItems, setRiskItems] = useState<GoalRiskItem[]>([]);
  const [roadmap, setRoadmap] = useState<RoadmapMilestone[]>([]);
  const [recommendations, setRecommendations] = useState<GoalRecommendation[]>([]);
  const [goalInsights, setGoalInsights] = useState<GoalInsight[]>([]);

  const [dataLoading, setDataLoading] = useState(true);
  const [dataError, setDataError] = useState<string | null>(null);

  useEffect(() => {
    if (!goalId || !userId) return;
    const loadData = async () => {
      setDataLoading(true);
      setDataError(null);
      try {
        const [dash, proj, health, healthHist, risks, road, recs, ins] = await Promise.all([
          apiGetGoalDashboard(goalId, userId).catch(() => null),
          apiGetGoalProjections(goalId).catch(() => [] as GoalProjection[]),
          apiGetGoalHealthScore(goalId).catch(() => null),
          fetchGoalHealthHistory(userId, 6).catch(() => [] as GoalHealthHistory[]),
          apiGetGoalRiskAnalysis(goalId).catch(() => [] as GoalRiskItem[]),
          apiGetGoalRoadmap(goalId).catch(() => [] as RoadmapMilestone[]),
          apiGetGoalRecommendations(goalId).catch(() => [] as GoalRecommendation[]),
          apiGetGoalInsightsByGoalId(goalId).catch(() => [] as GoalInsight[]),
        ]);
        if (dash) setDashboard(dash);
        if (proj && proj.length > 0) setProjections(proj);
        if (health) setHealthScore(health);
        if (healthHist && healthHist.length > 0) setHealthHistory(healthHist);
        if (risks && risks.length > 0) setRiskItems(risks);
        if (road && road.length > 0) setRoadmap(road);
        if (recs && recs.length > 0) setRecommendations(recs);
        if (ins && ins.length > 0) setGoalInsights(ins);
      } catch (e: any) {
        setDataError(e?.message || "Failed to load goal data");
      }
      setDataLoading(false);
    };
    loadData();
  }, [goalId, userId]);

  if (!goalId) {
    return (
      <PageContainer>
        <div className="flex flex-col items-center justify-center py-20 px-6">
          <AlertCircle size={32} className="text-danger mb-4" />
          <h2 className="text-lg font-bold text-foreground">Invalid goal ID</h2>
        </div>
      </PageContainer>
    );
  }

  if ((loading || dataLoading || intelLoading) && !generating) return <LoadingSkeleton />;

  if (!goal) {
    return (
      <PageContainer>
        <div className="flex flex-col items-center justify-center py-20 px-6">
          <div className="w-16 h-16 rounded-2xl bg-danger/5 border border-danger/10 flex items-center justify-center mb-4">
            <AlertCircle size={28} className="text-danger" />
          </div>
          <h2 className="text-lg font-bold text-foreground mb-2">Goal Not Found</h2>
          <p className="text-sm text-muted-foreground mb-6">The goal you are looking for does not exist or may have been deleted.</p>
          <button onClick={() => router.push("/goals")}
            className="h-11 px-6 rounded-xl bg-gradient-to-r from-primary to-success text-primary-foreground text-sm font-semibold flex items-center gap-2 hover:shadow-[0_0_20px_rgba(0,255,136,0.3)] transition-all">
            <ArrowLeft size={16} /> Back to Goals
          </button>
        </div>
      </PageContainer>
    );
  }

  if (error || dataError) {
    return (
      <PageContainer>
        <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
          className="flex flex-col items-center justify-center py-16 px-6 rounded-2xl border border-danger/10 glass bg-danger/5">
          <div className="w-16 h-16 rounded-2xl flex items-center justify-center mb-4 border border-danger/20 bg-danger/10">
            <AlertCircle size={28} className="text-danger" />
          </div>
          <h3 className="text-lg font-bold text-foreground mb-2">Something went wrong</h3>
          <p className="text-sm text-muted-foreground text-center max-w-md mb-6">{error || dataError}</p>
          <button onClick={() => { refresh(); window.location.reload(); }}
            className="px-5 py-2.5 rounded-xl text-sm font-semibold border border-danger/20 bg-danger/10 text-danger hover:shadow-[0_0_20px_rgba(255,77,77,0.1)] transition-all flex items-center gap-2">
            <Loader2 size={14} className="animate-spin" /> Try Again
          </button>
        </motion.div>
      </PageContainer>
    );
  }

  const yearsRemaining = Math.max(0, Math.round(
    (new Date(goal.target_date).getTime() - Date.now()) / (365.25 * 24 * 60 * 60 * 1000)
  ));

  const sortedProjections = [...projections].sort((a, b) => a.projection_year - b.projection_year);
  const chartData = sortedProjections.map(p => ({
    year: String(p.projection_year),
    Optimistic: p.optimistic,
    Realistic: p.realistic,
    Pessimistic: p.pessimistic,
    Required: p.required_value,
    "Inflation Adj.": p.inflation_adjusted,
  }));

  const statusColors: Record<string, string> = {
    active: "text-success bg-success/10 border-success/20",
    completed: "text-cyan bg-cyan/10 border-cyan/20",
    paused: "text-warning bg-warning/10 border-warning/20",
  };

  const healthItems = [
    { key: "savings_rate" as const, label: "Savings Rate" },
    { key: "sip_consistency" as const, label: "SIP Consistency" },
    { key: "goal_progress" as const, label: "Goal Progress" },
    { key: "diversification" as const, label: "Diversification" },
    { key: "risk_alignment" as const, label: "Risk Alignment" },
    { key: "inflation_readiness" as const, label: "Inflation Readiness" },
  ];

  const summaryCards = [
    { label: "Target Amount", value: formatCurrency(goal.target_amount), icon: Target, color: "var(--primary)" },
    { label: "Current Savings", value: formatCurrency(goal.current_amount || goal.current_savings || 0), icon: Wallet, color: "var(--success)" },
    { label: "Required SIP", value: formatCurrency(goal.monthly_contribution), icon: TrendingUp, color: "var(--warning)" },
    { label: "Target Date", value: new Date(goal.target_date).toLocaleDateString("en-IN", { month: "short", year: "numeric" }), icon: Calendar, color: "var(--cyan)" },
    { label: "Years Remaining", value: String(yearsRemaining), icon: Clock, color: "var(--muted-foreground)" },
    { label: "Achievement Prob.", value: dashboard ? `${Math.round(dashboard.achievement_probability)}%` : "—", icon: Gauge, color: dashboard ? getProgressColor(dashboard.achievement_probability) : "var(--muted-foreground)" },
  ];

  const goalAlerts = alerts.filter(a => a.goal_id === goalId || !a.goal_id);

  return (
    <PageContainer>
      {/* Generating AI Analysis overlay */}
      {generating && (
        <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}
          className="rounded-2xl border border-primary/20 glass bg-primary/5 p-5 mb-2">
          <div className="flex items-center gap-4">
            <div className="relative w-10 h-10">
              <div className="absolute inset-0 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center">
                <Brain size={18} className="text-primary" />
              </div>
              <motion.div className="absolute -inset-1 rounded-xl border border-primary/30"
                animate={{ opacity: [0.3, 0.8, 0.3], scale: [1, 1.05, 1] }}
                transition={{ duration: 2, repeat: Infinity }} />
            </div>
            <div className="flex-1">
              <p className="text-sm font-bold text-foreground">Generating AI Analysis</p>
              <p className="text-xs text-muted-foreground mt-0.5">
                Our AI Wealth Engine is analyzing your goal data, running Monte Carlo simulations, and generating personalized recommendations...
              </p>
            </div>
            <Loader2 size={20} className="text-primary animate-spin shrink-0" />
          </div>
        </motion.div>
      )}

      {/* Header */}
      <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} className="flex items-center gap-4">
        <button onClick={() => router.push("/goals")}
          className="w-10 h-10 rounded-xl bg-card border border-border flex items-center justify-center text-muted-foreground hover:text-foreground hover:border-border/80 transition-all shrink-0">
          <ArrowLeft size={18} />
        </button>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="text-2xl lg:text-3xl font-bold text-foreground tracking-tight">{goal.name}</h1>
            <span className={clsx("px-2.5 py-0.5 text-[10px] font-bold rounded-md border", statusColors[goal.status] || statusColors.active)}>
              {goal.status.charAt(0).toUpperCase() + goal.status.slice(1)}
            </span>
          </div>
          <p className="text-sm text-muted-foreground mt-0.5">
            Target: {formatCurrency(goal.target_amount)} {"·"} {goal.category.replace(/_/g, " ").replace(/\b\w/g, c => c.toUpperCase())} {"·"} {goal.priority.charAt(0).toUpperCase() + goal.priority.slice(1)}
          </p>
        </div>
      </motion.div>

      {/* ===================================================== */}
      {/* SECTION 1: GOAL OVERVIEW + PROBABILITY BREAKDOWN */}
      {/* ===================================================== */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
        {summaryCards.map((card, i) => (
          <motion.div key={card.label} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}
            className="rounded-2xl border border-border glass p-4">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-[10px] font-semibold text-muted uppercase tracking-wider">{card.label}</h3>
              <div className="w-7 h-7 rounded-lg flex items-center justify-center bg-white/[0.03] border border-border shrink-0">
                <card.icon size={12} style={{ color: card.color }} />
              </div>
            </div>
            <p className="text-lg font-bold text-foreground tracking-tight">{card.value}</p>
          </motion.div>
        ))}
      </div>

      {/* Probability Breakdown Donut */}
      {probability && (
        <Section title="Probability Breakdown" icon={<PieChart size={14} className="text-primary" />} delay={0.08}
          explain={{ title: "Probability Breakdown", sections: [
            { title: "What This Means", content: "Shows the likelihood of full success, partial success, or failure based on Monte Carlo simulations.", icon: "lightbulb" },
            { title: "Why It Matters", content: "A high success probability means your current plan is on track. Partial success means you may achieve most but not all of your target.", icon: "trending" },
            { title: "How It Is Calculated", content: "Based on 10,000 Monte Carlo simulations using your current SIP, target amount, time horizon, and expected market returns.", icon: "chart" },
            { title: "How to Improve", content: "Increase SIP, extend timeline, or adjust target amount to shift probability toward success.", icon: "check" },
          ]}}
        >
          <div className="flex flex-col sm:flex-row items-center gap-6">
            <div className="relative">
              <ResponsiveContainer width={200} height={200}>
                <RechartsPieChart>
                  <Pie data={[
                    { name: "Success", value: probability.success },
                    { name: "Partial", value: probability.partial },
                    { name: "Failure", value: probability.failure },
                  ]} cx="50%" cy="50%" innerRadius={55} outerRadius={80} paddingAngle={3} dataKey="value" stroke="none">
                    <Cell fill="var(--success)" />
                    <Cell fill="var(--warning)" />
                    <Cell fill="var(--danger)" />
                  </Pie>
                  <Tooltip formatter={(v: any) => `${Math.round(v)}%`} />
                </RechartsPieChart>
              </ResponsiveContainer>
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <span className="text-xl font-bold text-foreground font-mono">{Math.round(probability.success)}%</span>
                <span className="text-[9px] text-muted-foreground">Success</span>
              </div>
            </div>
            <div className="flex-1 space-y-3 w-full">
              <div className="flex items-center justify-between p-3 rounded-xl bg-success/5 border border-success/20">
                <div className="flex items-center gap-2">
                  <div className="w-2.5 h-2.5 rounded-full bg-success" />
                  <span className="text-xs font-semibold text-foreground">Success Probability</span>
                </div>
                <span className="text-sm font-bold text-success font-mono">{Math.round(probability.success)}%</span>
              </div>
              <div className="flex items-center justify-between p-3 rounded-xl bg-warning/5 border border-warning/20">
                <div className="flex items-center gap-2">
                  <div className="w-2.5 h-2.5 rounded-full bg-warning" />
                  <span className="text-xs font-semibold text-foreground">Partial Success</span>
                </div>
                <span className="text-sm font-bold text-warning font-mono">{Math.round(probability.partial)}%</span>
              </div>
              <div className="flex items-center justify-between p-3 rounded-xl bg-danger/5 border border-danger/20">
                <div className="flex items-center gap-2">
                  <div className="w-2.5 h-2.5 rounded-full bg-danger" />
                  <span className="text-xs font-semibold text-foreground">Failure Probability</span>
                </div>
                <span className="text-sm font-bold text-danger font-mono">{Math.round(probability.failure)}%</span>
              </div>
              <div className="flex items-center gap-2 text-[10px] text-muted-foreground pt-1">
                <Activity size={10} />
                <span>{probability.simulations_run.toLocaleString()} simulations · {Math.round(probability.confidence)}% confidence</span>
              </div>
            </div>
          </div>
        </Section>
      )}

      {/* ===================================================== */}
      {/* SECTION 2: WHY IS MY PROBABILITY LOW? (Explainability) */}
      {/* ===================================================== */}
      <Section title="Score Explainability" icon={<Brain size={14} className="text-cyan" />} delay={0.12}
        explain={{ title: "Score Explainability Engine", sections: [
          { title: "What This Means", content: "Breaks down your goal probability into 6 factors so you can see exactly what is helping and what is hurting your chances.", icon: "lightbulb" },
          { title: "Why It Matters", content: "Without knowing why your score is low, you cannot take the right corrective action. This is your financial diagnostic.", icon: "trending" },
          { title: "How It Is Calculated", content: "Each factor is measured independently: savings rate vs income, time horizon adequacy, inflation impact on target, portfolio diversification, risk alignment with profile, and investment gap.", icon: "chart" },
          { title: "How to Improve", content: "Focus on negative contributors first. Even a 10% improvement in one factor can measurably increase your overall probability.", icon: "check" },
        ]}}
      >
        {scoreBreakdown ? (
          <ScoreBreakdownPanel breakdown={scoreBreakdown} />
        ) : (
          <div className="text-center py-6">
            <Brain size={24} className="text-muted-foreground mx-auto mb-2 opacity-40" />
            <p className="text-xs text-muted-foreground">Run goal analysis to see your score breakdown.</p>
          </div>
        )}
      </Section>

      {/* ===================================================== */}
      {/* SECTION 3: AI GOAL COACH */}
      {/* ===================================================== */}
      <Section title="AI Goal Coach" icon={<Zap size={14} className="text-primary" />} delay={0.16}
        explain={{ title: "AI Goal Coach", sections: [
          { title: "What This Means", content: "Your personal AI financial advisor that provides specific, quantified recommendations to improve your goal probability.", icon: "lightbulb" },
          { title: "Why It Matters", content: "Generic advice like 'save more' is not helpful. The AI Coach tells you exactly how much to save, how long to delay, and how to reallocate.", icon: "trending" },
          { title: "How It Is Calculated", content: "The AI runs hundreds of scenario simulations to find the combination of SIP increase, timeline adjustment, and allocation changes that maximize your success probability.", icon: "chart" },
          { title: "How to Take Action", content: "Apply recommendations directly. Each action shows its quantified impact on your success probability.", icon: "check" },
        ]}}
      >
        {aiCoach ? (
          <div className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className={clsx("p-3 rounded-xl border text-center", getProbBg(aiCoach.current_probability))}>
                <p className={clsx("text-lg font-bold font-mono", getProbColor(aiCoach.current_probability))}>
                  {Math.round(aiCoach.current_probability)}%
                </p>
                <p className="text-[9px] text-muted-foreground">Current</p>
              </div>
              <div className="p-3 rounded-xl bg-success/5 border border-success/20 text-center">
                <p className="text-lg font-bold text-success font-mono">{Math.round(aiCoach.target_probability)}%</p>
                <p className="text-[9px] text-muted-foreground">Target</p>
              </div>
              <div className="p-3 rounded-xl bg-primary/5 border border-primary/20 text-center">
                <p className="text-lg font-bold text-primary font-mono">{Math.round(aiCoach.impact_score)}%</p>
                <p className="text-[9px] text-muted-foreground">Potential Impact</p>
              </div>
              <div className="p-3 rounded-xl bg-cyan/5 border border-cyan/20 text-center">
                <p className="text-lg font-bold text-cyan font-mono">{Math.round(aiCoach.confidence_score)}%</p>
                <p className="text-[9px] text-muted-foreground">Coach Confidence</p>
              </div>
            </div>

            {aiCoach.coach_message && (
              <div className="p-4 rounded-xl bg-primary/5 border border-primary/20 flex items-start gap-3">
                <Brain size={18} className="text-primary shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-bold text-foreground mb-1">AI Wealth Coach Says</p>
                  <p className="text-xs text-muted-foreground leading-relaxed">{aiCoach.coach_message}</p>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {aiCoach.recommended_sip_increase > 0 && (
                <div className="p-3 rounded-xl border border-border bg-white/[0.02]">
                  <div className="flex items-center gap-2 mb-1.5">
                    <TrendingUp size={12} className="text-success" />
                    <span className="text-[10px] font-semibold text-muted uppercase">SIP Increase</span>
                  </div>
                  <p className="text-sm font-bold text-success font-mono">{formatCurrency(aiCoach.recommended_sip_increase)}</p>
                  <p className="text-[9px] text-muted-foreground mt-0.5">Recommended additional monthly investment</p>
                </div>
              )}
              {aiCoach.recommended_goal_delay > 0 && (
                <div className="p-3 rounded-xl border border-border bg-white/[0.02]">
                  <div className="flex items-center gap-2 mb-1.5">
                    <Clock size={12} className="text-warning" />
                    <span className="text-[10px] font-semibold text-muted uppercase">Goal Delay</span>
                  </div>
                  <p className="text-sm font-bold text-warning font-mono">{aiCoach.recommended_goal_delay} year{aiCoach.recommended_goal_delay !== 1 ? "s" : ""}</p>
                  <p className="text-[9px] text-muted-foreground mt-0.5">Suggested timeline extension</p>
                </div>
              )}
              {Object.keys(aiCoach.recommended_allocation_changes).length > 0 && (
                <div className="p-3 rounded-xl border border-border bg-white/[0.02]">
                  <div className="flex items-center gap-2 mb-1.5">
                    <PieChart size={12} className="text-cyan" />
                    <span className="text-[10px] font-semibold text-muted uppercase">Allocation</span>
                  </div>
                  <div className="space-y-1">
                    {Object.entries(aiCoach.recommended_allocation_changes).map(([key, val]) => (
                      <div key={key} className="flex items-center justify-between text-[10px]">
                        <span className="text-muted-foreground capitalize">{key.replace(/_/g, " ")}</span>
                        <span className={clsx("font-mono font-semibold", val > 0 ? "text-success" : "text-danger")}>{val > 0 ? "+" : ""}{val}%</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="text-center py-6">
            <Zap size={24} className="text-muted-foreground mx-auto mb-2 opacity-40" />
            <p className="text-xs text-muted-foreground">AI Coach analysis not yet available. Generate goal analysis to receive personalized coaching.</p>
          </div>
        )}
      </Section>

      {/* ===================================================== */}
      {/* SECTION 4: IMPACT SIMULATOR */}
      {/* ===================================================== */}
      <Section title="Impact Simulator" icon={<Sliders size={14} className="text-cyan" />} delay={0.2}
        explain={{ title: "Impact Simulator", sections: [
          { title: "What This Means", content: "Instantly see how changing your SIP, timeline, or allocation affects your goal probability. Interactive scenario testing.", icon: "lightbulb" },
          { title: "Why It Matters", content: "You can experiment with different strategies without actually changing your plan. Find the optimal approach before committing.", icon: "trending" },
          { title: "How It Is Calculated", content: "Each scenario runs projections using your current financial data and market assumptions to calculate the new probability.", icon: "chart" },
          { title: "How to Use", content: "Click any scenario to see detailed impact. Use the insights to decide which changes to apply to your goal.", icon: "check" },
        ]}}
      >
        <ImpactSimulator simulations={simulations} currentProbability={dashboard?.achievement_probability ?? 0} />
      </Section>

      {/* ===================================================== */}
      {/* SECTION 4B: WHAT-IF SIMULATOR */}
      {/* ===================================================== */}
      <Section title="What-If Simulator" icon={<Sliders size={14} className="text-emerald" />} delay={0.22}
        explain={{ title: "What-If Simulator", sections: [
          { title: "What This Means", content: "An interactive sandbox where you can adjust key variables and immediately see how your goal changes. Experiment risk-free.", icon: "lightbulb" },
          { title: "Why It Matters", content: "Small changes can have outsized impact. See exactly how modifying your SIP, target, or timeline affects your probability of success.", icon: "trending" },
          { title: "How It Is Calculated", content: "Each simulation runs the same projection engine with your custom parameters and compares the result to your baseline.", icon: "chart" },
          { title: "How to Use", content: "Drag any slider or pick a date, then click Simulate. Use the before/after comparison to decide your next move.", icon: "check" },
        ]}}
      >
        <WhatIfSimulator
          goalId={goalId}
          userId={userId}
          currentSip={goal.monthly_contribution ?? 0}
          currentTarget={goal.target_amount ?? 0}
          currentDate={goal.target_date ?? ""}
          currentReturn={(goal.expected_return ?? 0.10) * 100}
          currentProb={dashboard?.achievement_probability ?? 0}
        />
      </Section>

      {/* ===================================================== */}
      {/* SECTION 5: MONTE CARLO ANALYSIS */}
      {/* ===================================================== */}
      {probability && (
        <Section title="Monte Carlo Analysis" icon={<Activity size={14} className="text-purple" />} delay={0.24}
          explain={{ title: "Monte Carlo Analysis", sections: [
            { title: "What This Means", content: "An institutional-grade simulation that runs thousands of random market scenarios to calculate your true probability of success.", icon: "lightbulb" },
            { title: "Why It Matters", content: "Single-point estimates are misleading. Monte Carlo accounts for market volatility and sequence-of-returns risk.", icon: "trending" },
            { title: "How It Is Calculated", content: "Each simulation randomly varies annual returns based on historical volatility. The success rate is the percentage of simulations where you meet your target.", icon: "chart" },
            { title: "How to Improve", content: "Focus on increasing your margin of safety - higher SIP, lower target, or longer timeline all reduce the chance of being caught by bad market sequences.", icon: "check" },
          ]}}
        >
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3 rounded-xl bg-success/5 border border-success/20 text-center">
              <p className="text-xs text-muted-foreground">Median Outcome</p>
              <p className="text-sm font-bold text-foreground font-mono mt-1">
                {probability.simulations_run > 0 ? formatCrLakh(probability.median_outcome) : "—"}
              </p>
            </div>
            <div className="p-3 rounded-xl bg-emerald/5 border border-emerald/20 text-center">
              <p className="text-xs text-muted-foreground">Best Case</p>
              <p className="text-sm font-bold text-success font-mono mt-1">
                {probability.simulations_run > 0 ? formatCrLakh(probability.best_case_outcome) : "—"}
              </p>
            </div>
            <div className="p-3 rounded-xl bg-danger/5 border border-danger/20 text-center">
              <p className="text-xs text-muted-foreground">Worst Case</p>
              <p className="text-sm font-bold text-danger font-mono mt-1">
                {probability.simulations_run > 0 ? formatCrLakh(probability.worst_case_outcome) : "—"}
              </p>
            </div>
            <div className="p-3 rounded-xl bg-primary/5 border border-primary/20 text-center">
              <p className="text-xs text-muted-foreground">Simulations</p>
              <p className="text-sm font-bold text-primary font-mono mt-1">
                {probability.simulations_run > 0 ? probability.simulations_run.toLocaleString() : "—"}
              </p>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-3">
            <div className="p-3 rounded-xl bg-white/[0.02] border border-border text-center">
              <p className="text-[10px] text-muted-foreground">10th Percentile</p>
              <p className="text-sm font-bold text-danger font-mono">{formatCrLakh(probability.percentile_10)}</p>
            </div>
            <div className="p-3 rounded-xl bg-white/[0.02] border border-border text-center">
              <p className="text-[10px] text-muted-foreground">50th Percentile (Median)</p>
              <p className="text-sm font-bold text-foreground font-mono">{formatCrLakh(probability.percentile_50)}</p>
            </div>
            <div className="p-3 rounded-xl bg-white/[0.02] border border-border text-center">
              <p className="text-[10px] text-muted-foreground">90th Percentile</p>
              <p className="text-sm font-bold text-success font-mono">{formatCrLakh(probability.percentile_90)}</p>
            </div>
          </div>

          {/* Outcome Distribution Visualization */}
          {probability.percentile_10 && probability.percentile_50 && probability.percentile_90 && (
            <div className="mt-4 pt-4 border-t border-border/50">
              <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-3">Outcome Range Distribution</p>
              <div className="relative h-16">
                {/* Range track */}
                <div className="absolute top-1/2 -translate-y-1/2 left-0 right-0 h-2 rounded-full bg-gradient-to-r from-danger via-warning via-success to-emerald" />
                {/* P10 marker */}
                <div className="absolute top-0" style={{ left: "10%" }}>
                  <div className="flex flex-col items-center -translate-x-1/2">
                    <div className="w-0.5 h-9 bg-danger/60" />
                    <div className="flex items-center gap-1 mt-0.5">
                      <div className="w-2 h-2 rounded-full bg-danger" />
                      <span className="text-[8px] font-mono text-danger font-bold">P10</span>
                    </div>
                    <span className="text-[7px] text-muted-foreground font-mono">{formatCrLakh(probability.percentile_10)}</span>
                  </div>
                </div>
                {/* P50 marker */}
                <div className="absolute top-0" style={{ left: "50%" }}>
                  <div className="flex flex-col items-center -translate-x-1/2">
                    <div className="w-0.5 h-9 bg-foreground/40" />
                    <div className="flex items-center gap-1 mt-0.5">
                      <div className="w-2 h-2 rounded-full bg-foreground" />
                      <span className="text-[8px] font-mono text-foreground font-bold">P50</span>
                    </div>
                    <span className="text-[7px] text-muted-foreground font-mono">{formatCrLakh(probability.percentile_50)}</span>
                  </div>
                </div>
                {/* P90 marker */}
                <div className="absolute top-0" style={{ left: "90%" }}>
                  <div className="flex flex-col items-center -translate-x-1/2">
                    <div className="w-0.5 h-9 bg-success/60" />
                    <div className="flex items-center gap-1 mt-0.5">
                      <div className="w-2 h-2 rounded-full bg-success" />
                      <span className="text-[8px] font-mono text-success font-bold">P90</span>
                    </div>
                    <span className="text-[7px] text-muted-foreground font-mono">{formatCrLakh(probability.percentile_90)}</span>
                  </div>
                </div>
              </div>
              {/* Probability bands */}
              <div className="grid grid-cols-3 gap-2 mt-3">
                <div className="p-2 rounded-lg bg-danger/5 border border-danger/20 text-center">
                  <p className="text-[8px] text-muted-foreground">Failure Zone</p>
                  <p className="text-[10px] font-bold text-danger font-mono">{Math.round(probability.failure)}%</p>
                </div>
                <div className="p-2 rounded-lg bg-warning/5 border border-warning/20 text-center">
                  <p className="text-[8px] text-muted-foreground">Partial Success</p>
                  <p className="text-[10px] font-bold text-warning font-mono">{Math.round(probability.partial)}%</p>
                </div>
                <div className="p-2 rounded-lg bg-success/5 border border-success/20 text-center">
                  <p className="text-[8px] text-muted-foreground">Success Zone</p>
                  <p className="text-[10px] font-bold text-success font-mono">{Math.round(probability.success)}%</p>
                </div>
              </div>
            </div>
          )}
        </Section>
      )}

      {/* ===================================================== */}
      {/* SECTION 6: LIFE EVENTS ENGINE */}
      {/* ===================================================== */}
      <Section title="Life Events Engine" icon={<Heart size={14} className="text-pink" />} delay={0.28}
        explain={{ title: "Life Events Engine", sections: [
          { title: "What This Means", content: "Major life events like promotions, marriage, or inheritance can significantly impact your goal probability. Track them to see the effect.", icon: "lightbulb" },
          { title: "Why It Matters", content: "Life changes are the biggest driver of financial outcomes. Planning for them turns uncertainty into opportunity.", icon: "trending" },
          { title: "How It Is Calculated", content: "Each event's financial impact is factored into your goal projections. Positive events increase available SIP, negative events reduce it.", icon: "chart" },
          { title: "How to Benefit", content: "Add all expected life events to get a more accurate financial forecast. Update events as they materialize.", icon: "check" },
        ]}}
      >
        <LifeEventsPanel
          events={lifeEvents.filter(e => !e.goal_id || e.goal_id === goalId)}
          onAdd={addLifeEvent}
        />
      </Section>

      {/* ===================================================== */}
      {/* SECTION 7: GOAL DEPENDENCY GRAPH */}
      {/* ===================================================== */}
      <Section title="Goal Dependency Map" icon={<GitBranch size={14} className="text-primary" />} delay={0.32}
        explain={{ title: "Goal Dependency Map", sections: [
          { title: "What This Means", content: "Shows how your goals relate to each other. Some goals must be achieved before others (e.g., emergency fund before house purchase).", icon: "lightbulb" },
          { title: "Why It Matters", content: "Understanding dependencies helps you prioritize. Failing at a foundational goal can cascade to all dependent goals.", icon: "trending" },
          { title: "How It Is Calculated", content: "Based on goal dependencies you configure. The system analyzes target dates and amounts to suggest optimal ordering.", icon: "chart" },
          { title: "How to Use", content: "Review the dependency chain. Ensure foundational goals are adequately funded before allocating to dependent goals.", icon: "check" },
        ]}}
      >
        <DependencyGraph goals={goals} dependencies={dependencies} allocations={optimizer?.allocations} />
      </Section>

      {/* ===================================================== */}
      {/* SECTION 8: GOAL STRESS TESTING */}
      {/* ===================================================== */}
      <Section title="Stress Testing" icon={<Shield size={14} className="text-warning" />} delay={0.36}
        explain={{ title: "Goal Stress Testing", sections: [
          { title: "What This Means", content: "Tests how your goal would survive adverse market conditions like a crash, high inflation, or low returns.", icon: "lightbulb" },
          { title: "Why It Matters", content: "Your plan should be resilient, not just optimistic. Stress tests reveal vulnerabilities before they become crises.", icon: "trending" },
          { title: "How It Is Calculated", content: "Each scenario applies specific shocks (e.g., -30% market, +3% inflation) and recalculates your probability and projected corpus.", icon: "chart" },
          { title: "How to Improve", content: "If stress test results are poor, increase your safety margin through higher SIP, lower target, or more defensive allocation.", icon: "check" },
        ]}}
      >
        {stressTests.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {stressTests.map((test, i) => {
              const isSevere = test.impact_difference < -20;
              const isModerate = test.impact_difference < -10;
              return (
                <motion.div key={test.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }}
                  className={clsx("p-4 rounded-xl border", isSevere ? "bg-danger/5 border-danger/20" : isModerate ? "bg-warning/5 border-warning/20" : "bg-success/5 border-success/20")}>
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <AlertTriangle size={14} className={isSevere ? "text-danger" : isModerate ? "text-warning" : "text-success"} />
                      <span className="text-xs font-bold text-foreground">{test.scenario_name}</span>
                    </div>
                    <span className={clsx("text-[9px] font-bold px-2 py-0.5 rounded border", isSevere ? "text-danger border-danger/20 bg-danger/10" : isModerate ? "text-warning border-warning/20 bg-warning/10" : "text-success border-success/20 bg-success/10")}>
                      {test.impact_difference > 0 ? "+" : ""}{Math.round(test.impact_difference)}%
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-[10px]">
                    <div><span className="text-muted-foreground">Original</span><p className="text-foreground font-semibold font-mono">{Math.round(test.original_probability)}%</p></div>
                    <div><span className="text-muted-foreground">Stressed</span><p className={clsx("font-semibold font-mono", getProbColor(test.stressed_probability))}>{Math.round(test.stressed_probability)}%</p></div>
                    <div><span className="text-muted-foreground">Projected</span><p className="text-foreground font-semibold font-mono">{formatCrLakh(test.projected_corpus)}</p></div>
                    <div><span className="text-muted-foreground">Stressed Corpus</span><p className="text-danger font-semibold font-mono">{formatCrLakh(test.stressed_corpus)}</p></div>
                  </div>
                  {test.recovery_sip_required > 0 && (
                    <div className="mt-2 pt-2 border-t border-border/50 flex items-center gap-1.5 text-[10px]">
                      <TrendingUp size={10} className="text-warning" />
                      <span className="text-muted-foreground">Recovery SIP:</span>
                      <span className="text-warning font-bold font-mono">{formatCurrency(test.recovery_sip_required)}/mo</span>
                    </div>
                  )}
                </motion.div>
              );
            })}
          </div>
        ) : (
          <div className="text-center py-6">
            <Shield size={24} className="text-muted-foreground mx-auto mb-2 opacity-40" />
            <p className="text-xs text-muted-foreground">No stress test data available. Generate stress scenarios to see how your goal performs under adverse conditions.</p>
          </div>
        )}
      </Section>

      {/* ===================================================== */}
      {/* SECTION 9: GOAL MILESTONES */}
      {/* ===================================================== */}
      <Section title="Goal Milestones" icon={<Award size={14} className="text-success" />} delay={0.4}
        explain={{ title: "Goal Milestones", sections: [
          { title: "What This Means", content: "Visual progress markers at 25%, 50%, 75%, and 100% of your goal. Achieved milestones are highlighted.", icon: "lightbulb" },
          { title: "Why It Matters", content: "Milestones break a large goal into manageable chunks. Each achievement provides motivation and validates your strategy.", icon: "trending" },
          { title: "How It Is Calculated", content: "Milestones are based on your progress toward the target amount and projected timeline. The system tracks when each is achieved.", icon: "chart" },
          { title: "How to Use", content: "Celebrate achieved milestones. If progress is slow, use them as checkpoints to review and adjust your plan.", icon: "check" },
        ]}}
      >
        {milestones.length > 0 ? (
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              {[25, 50, 75, 100].map(pct => {
                const achieved = milestones.find(m => Math.round(m.milestone_percentage) === pct)?.is_achieved ?? false;
                return (
                  <div key={pct} className="flex-1 flex flex-col items-center gap-2">
                    <div className={clsx(
                      "w-full h-2 rounded-full transition-all",
                      achieved ? "bg-success" : "bg-border"
                    )} />
                    <div className={clsx(
                      "w-8 h-8 rounded-full border-2 flex items-center justify-center text-xs font-bold transition-all",
                      achieved ? "border-success bg-success/10 text-success" : "border-border bg-card text-muted-foreground"
                    )}>
                      {achieved ? <CheckCircle size={14} /> : `${pct}%`}
                    </div>
                    <span className={clsx("text-[9px] font-semibold", achieved ? "text-success" : "text-muted-foreground")}>
                      {pct === 25 ? "Started" : pct === 50 ? "Half Way" : pct === 75 ? "Almost There" : "Complete"}
                    </span>
                  </div>
                );
              })}
            </div>
            {milestones.filter(m => m.is_achieved).length > 0 && (
              <div className="p-3 rounded-xl bg-success/5 border border-success/20">
                <p className="text-[10px] font-semibold text-success flex items-center gap-1.5">
                  <CheckCircle size={10} />
                  {milestones.filter(m => m.is_achieved).length} milestone{milestones.filter(m => m.is_achieved).length !== 1 ? "s" : ""} achieved
                </p>
                <div className="flex flex-wrap gap-2 mt-1.5">
                  {milestones.filter(m => m.is_achieved).map(m => (
                    <span key={m.id} className="text-[9px] text-muted-foreground bg-white/[0.03] px-2 py-0.5 rounded border border-border/50">
                      {m.milestone_label} — {m.achieved_date ? new Date(m.achieved_date).toLocaleDateString("en-IN") : ""}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="text-center py-6">
            <Award size={24} className="text-muted-foreground mx-auto mb-2 opacity-40" />
            <p className="text-xs text-muted-foreground">No milestones configured. Generate goal milestones to track your progress visually.</p>
          </div>
        )}
      </Section>

      {/* ===================================================== */}
      {/* SECTION 10: GOAL TIMELINE (Activity Log) */}
      {/* ===================================================== */}
      <Section title="Activity Timeline" icon={<History size={14} className="text-primary" />} delay={0.44}
        explain={{ title: "Activity Timeline", sections: [
          { title: "What This Means", content: "A chronological log of every action taken on this goal, from creation to probability changes to milestone achievements.", icon: "lightbulb" },
          { title: "Why It Matters", content: "See how your goal has evolved over time. Understand what actions led to probability improvements or declines.", icon: "trending" },
          { title: "How It Is Calculated", content: "Every significant action (create, update, simulate, achieve) is automatically logged with timestamps and metadata.", icon: "chart" },
          { title: "How to Use", content: "Review the timeline to understand your goal's history. Use it to identify what strategies worked best.", icon: "check" },
        ]}}
      >
        {activityLog.length > 0 ? (
          <div className="relative pl-6">
            <div className="absolute left-[7px] top-2 bottom-2 w-0.5 bg-border" />
            <div className="space-y-3">
              {activityLog.slice(0, 15).map((log, i) => {
                const typeColors: Record<string, string> = {
                  created: "bg-primary/10 border-primary/20",
                  updated: "bg-cyan/10 border-cyan/20",
                  modified: "bg-warning/10 border-warning/20",
                  simulation: "bg-purple/10 border-purple/20",
                  probability_changed: "bg-orange/10 border-orange/20",
                  milestone: "bg-success/10 border-success/20",
                  completed: "bg-success/10 border-success/20",
                  alert: "bg-danger/10 border-danger/20",
                };
                const typeIcons: Record<string, any> = {
                  created: CheckCircle, updated: RefreshCw, modified: Edit,
                  simulation: Activity, probability_changed: TrendingUp,
                  milestone: Award, completed: CheckCircle, alert: Bell,
                };
                const Icon = typeIcons[log.activity_type] || Info;
                return (
                  <div key={log.id || i} className="relative flex items-start gap-3">
                    <div className={clsx("absolute -left-[19px] w-[14px] h-[14px] rounded-full border-2 flex items-center justify-center bg-card z-10",
                      typeColors[log.activity_type] || "border-border bg-card"
                    )}>
                      <Icon size={6} className="text-muted-foreground" />
                    </div>
                    <div className="flex-1 min-w-0 pb-3">
                      <div className="flex items-center gap-2">
                        <p className="text-xs font-semibold text-foreground">{log.activity_label}</p>
                        <span className="text-[9px] text-muted-foreground font-mono">
                          {new Date(log.created_at).toLocaleDateString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}
                        </span>
                      </div>
                      {log.description && (
                        <p className="text-[10px] text-muted-foreground mt-0.5">{log.description}</p>
                      )}
                      {(log.old_value || log.new_value) && (
                        <div className="flex items-center gap-2 mt-1 text-[9px] font-mono">
                          {log.old_value && <span className="text-danger line-through">{log.old_value}</span>}
                          {log.new_value && <span className="text-success">{log.new_value}</span>}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="text-center py-6">
            <History size={24} className="text-muted-foreground mx-auto mb-2 opacity-40" />
            <p className="text-xs text-muted-foreground">No activities logged yet. Actions on this goal will appear here chronologically.</p>
          </div>
        )}
      </Section>

      {/* ===================================================== */}
      {/* SECTION 11: AI ALERT CENTER */}
      {/* ===================================================== */}
      {goalAlerts.length > 0 && (
        <Section title="Alerts & Notifications" icon={<Bell size={14} className="text-warning" />} delay={0.48}
          explain={{ title: "Alerts Center", sections: [
            { title: "What This Means", content: "Important notifications about changes in your goal probability, risk levels, and recommended actions.", icon: "lightbulb" },
            { title: "Why It Matters", content: "Alerts ensure you never miss a critical change in your financial plan. Proactive warnings help you stay on track.", icon: "trending" },
            { title: "How It Is Calculated", content: "The system monitors your goal metrics continuously and generates alerts when thresholds are breached or significant changes occur.", icon: "chart" },
            { title: "How to Use", content: "Review alerts promptly. HIGH severity alerts require immediate action. Dismiss alerts after addressing them.", icon: "check" },
          ]}}
        >
          <div className="space-y-2">
            {goalAlerts.map((alert) => {
              const severityIcon = { high: AlertCircle, medium: AlertTriangle, low: Info };
              const severityStyle = { high: "border-danger/20 bg-danger/5", medium: "border-warning/20 bg-warning/5", low: "border-cyan/20 bg-cyan/5" };
              const severityText = { high: "text-danger", medium: "text-warning", low: "text-cyan" };
              const Icon = severityIcon[alert.severity] || Info;
              return (
                <motion.div key={alert.id} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }}
                  className={clsx("p-3 rounded-xl border flex items-start gap-3", severityStyle[alert.severity])}>
                  <Icon size={14} className={clsx("shrink-0 mt-0.5", severityText[alert.severity])} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className={clsx("text-[9px] font-bold uppercase tracking-wider", severityText[alert.severity])}>{alert.severity}</span>
                      <p className="text-xs font-semibold text-foreground">{alert.title}</p>
                    </div>
                    <p className="text-[10px] text-muted-foreground mt-0.5">{alert.description}</p>
                    {alert.suggested_action && (
                      <p className="text-[10px] text-primary font-semibold mt-1">Suggested: {alert.suggested_action}</p>
                    )}
                  </div>
                  <button onClick={() => dismissAlert(alert.id)}
                    className="shrink-0 w-6 h-6 rounded-lg bg-white/5 flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors">
                    <X size={10} />
                  </button>
                </motion.div>
              );
            })}
          </div>
        </Section>
      )}

      {/* ===================================================== */}
      {/* EXISTING SECTIONS: Wealth Projection, Health, Insights, Risks, etc. */}
      {/* ===================================================== */}

      {/* Wealth Growth Projection */}
      <Section
        title="Wealth Growth Projection"
        icon={<LineChart size={14} className="text-primary" />}
        delay={0.52}
        explain={{
          title: "Wealth Growth Projection",
          sections: [
            { title: "What This Means", content: "Projects your wealth growth over time under optimistic, realistic, and pessimistic market scenarios, compared to your inflation-adjusted target.", icon: "lightbulb" },
            { title: "Why It Matters", content: "See if you are on track to meet your goal. The gap between projections and target shows how much more you need to save.", icon: "trending" },
            { title: "How It Is Calculated", content: "Based on your current SIP, expected returns (8-12% depending on risk profile), and 6% annual inflation adjustment.", icon: "chart" },
            { title: "How to Improve", content: "Increase your monthly SIP to close the gap between the realistic projection and the required target line.", icon: "check" },
          ]
        }}
      >
        {projections.length === 0 ? (
          <p className="text-xs text-muted-foreground text-center py-10">No projection data available for this goal.</p>
        ) : (
          <div className="w-full">
            <ResponsiveContainer width="100%" height={300}>
              <RechartsLineChart data={chartData} margin={{ top: 10, right: 20, left: 10, bottom: 30 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" opacity={0.5} />
                <XAxis dataKey="year" tick={{ fill: "var(--muted-foreground)", fontSize: 11 }} tickLine={false} axisLine={{ stroke: "var(--border)" }} angle={-25} textAnchor="end" height={45} />
                <YAxis tick={{ fill: "var(--muted-foreground)", fontSize: 10 }} tickLine={false} axisLine={{ stroke: "var(--border)" }} tickFormatter={(v: number) => formatCrLakh(v)} width={70} />
                <Tooltip contentStyle={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: 8, fontSize: 12 }}
                  formatter={(value: any, name: any) => [formatCurrency(Number(value) || 0), name]}
                  labelStyle={{ color: "var(--foreground)", fontWeight: 700, marginBottom: 4 }}
                  labelFormatter={(label: any) => `Year ${label}`} />
                <Legend wrapperStyle={{ fontSize: 11, color: "var(--muted-foreground)", paddingTop: 8 }} />
                <Line type="monotone" dataKey="Optimistic" stroke="#22c55e" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="Realistic" stroke="#3b82f6" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="Pessimistic" stroke="#ef4444" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="Required" stroke="#a855f7" strokeWidth={2} strokeDasharray="5 5" dot={false} />
                <Line type="monotone" dataKey="Inflation Adj." stroke="#f59e0b" strokeWidth={2} strokeDasharray="5 5" dot={false} />
              </RechartsLineChart>
            </ResponsiveContainer>
          </div>
        )}
      </Section>

      {/* Goal Health Score + AI Insights (side by side) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Section
          title="Goal Health Score"
          icon={<Gauge size={14} className="text-primary" />}
          delay={0.56}
          explain={{
            title: "Goal Health Score",
            sections: [
              { title: "What This Means", content: "A comprehensive health assessment of your goal across 6 dimensions: savings, consistency, progress, diversification, risk, and inflation readiness.", icon: "lightbulb" },
              { title: "Why It Matters", content: "The overall score tells you if your goal is healthy. Individual scores show specific areas needing attention.", icon: "trending" },
              { title: "How It Is Calculated", content: "Each dimension is scored 0-100 based on your actual data vs optimal benchmarks. The overall score is a weighted average.", icon: "chart" },
              { title: "How to Improve", content: "Identify your lowest-scoring dimension and take corrective action. A balanced score across all dimensions is the goal.", icon: "check" },
            ]
          }}
        >
          {healthScore ? (
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row items-center gap-5">
                <SimpleGauge value={healthScore.overall} size={100} label="Overall" />
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 flex-1 w-full">
                  {healthItems.map(item => {
                    const val = healthScore[item.key];
                    return (
                      <div key={item.key} className="p-2.5 rounded-xl bg-white/[0.02] border border-border">
                        <div className="flex items-center justify-between mb-1.5">
                          <p className="text-[9px] text-muted-foreground">{item.label}</p>
                          <p className={clsx("text-[10px] font-bold font-mono", getScoreColor(val))}>{val}%</p>
                        </div>
                        <div className="w-full h-1.5 bg-border rounded-full overflow-hidden">
                          <div className={clsx("h-full rounded-full", val >= 80 ? "bg-success" : val >= 50 ? "bg-warning" : "bg-danger")}
                            style={{ width: `${val}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
              {healthHistory.length > 1 && (
                <div className="rounded-xl bg-white/[0.01] border border-border/50 p-3">
                  <p className="text-[10px] font-semibold text-muted-foreground mb-2">Score Trend (Last {healthHistory.length})</p>
                  <div className="flex items-end gap-1 h-12">
                    {healthHistory.map((h, i) => {
                      const maxVal = Math.max(...healthHistory.map(x => x.overall_score), 100);
                      const heightPct = (h.overall_score / maxVal) * 100;
                      return (
                        <div key={h.id || i} className="flex-1 flex flex-col items-center gap-0.5">
                          <div className="w-full rounded-t bg-gradient-to-t from-primary/40 to-primary transition-all duration-300"
                            style={{ height: `${Math.max(heightPct, 4)}%` }} />
                          <span className="text-[7px] font-mono text-muted-foreground">{Math.round(h.overall_score)}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <p className="text-xs text-muted-foreground text-center py-8">No health data available.</p>
          )}
        </Section>

        <Section
          title="AI Insights"
          icon={<Lightbulb size={14} className="text-primary" />}
          delay={0.6}
        >
          {goalInsights.length === 0 ? (
            <p className="text-xs text-muted-foreground text-center py-8">No insights available yet.</p>
          ) : (
            <div className="space-y-2 max-h-[360px] overflow-y-auto pr-1">
              {goalInsights.map((insight, i) => {
                const { icon: Icon, color } = getInsightIcon(insight.category || "analysis");
                return (
                  <motion.div key={insight.id || i} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.03 }}
                    className="flex items-start gap-3 p-3 rounded-xl bg-white/[0.02] border border-border hover:bg-white/[0.04] transition-colors">
                    <div className={clsx("w-8 h-8 rounded-lg flex items-center justify-center shrink-0", color)}><Icon size={14} /></div>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-foreground">{insight.title}</p>
                      <p className="text-[10px] text-muted-foreground mt-0.5 leading-relaxed">{insight.description}</p>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}
        </Section>
      </div>

      {/* Risk Analysis */}
      <Section
        title="Risk Analysis"
        icon={<AlertTriangle size={14} className="text-warning" />}
        delay={0.64}
        explain={{
          title: "Risk Analysis",
          sections: [
            { title: "What This Means", content: "Identifies specific risks that could derail your goal, categorized by severity (high/medium/low).", icon: "lightbulb" },
            { title: "Why It Matters", content: "Awareness of risks allows you to proactively mitigate them rather than reactively scrambling when problems arise.", icon: "trending" },
            { title: "How It Is Calculated", content: "Risks are identified by analyzing your savings gap, portfolio concentration, inflation exposure, and timeline pressure.", icon: "chart" },
            { title: "How to Mitigate", content: "Address high-severity risks first. Each risk item includes specific recommendations for mitigation.", icon: "check" },
          ]
        }}
      >
        {riskItems.length === 0 ? (
          <p className="text-xs text-muted-foreground text-center py-8">No risks identified for this goal.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {riskItems.map((risk, i) => {
              const sc = getSeverityConfig(risk.severity);
              const Icon = sc.icon;
              return (
                <motion.div key={risk.id || i} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}
                  className={clsx("p-4 rounded-xl border", sc.bg, sc.border)}>
                  <div className="flex items-center gap-2 mb-1.5">
                    <Icon size={14} className={sc.color} />
                    <span className={clsx("text-[10px] font-bold uppercase tracking-wider", sc.color)}>{risk.severity}</span>
                    <p className="text-xs font-semibold text-foreground">{risk.title}</p>
                  </div>
                  <p className="text-[11px] text-muted-foreground leading-relaxed pl-7">{risk.description}</p>
                </motion.div>
              );
            })}
          </div>
        )}
      </Section>

      {/* Wealth Roadmap */}
      <Section
        title="Wealth Roadmap"
        icon={<Flag size={14} className="text-primary" />}
        delay={0.68}
        explain={{
          title: "Wealth Roadmap",
          sections: [
            { title: "What This Means", content: "A year-by-year roadmap of key milestones on your journey to achieving this goal.", icon: "lightbulb" },
            { title: "Why It Matters", content: "A clear roadmap turns a distant goal into a series of achievable steps. Each milestone is a checkpoint.", icon: "trending" },
            { title: "How It Is Calculated", content: "Milestones are generated based on your projected wealth accumulation and target date.", icon: "chart" },
            { title: "How to Use", content: "Track progress against roadmap milestones. If you fall behind, adjust your SIP or timeline early.", icon: "check" },
          ]
        }}
      >
        {roadmap.length === 0 ? (
          <p className="text-xs text-muted-foreground text-center py-8">No roadmap generated yet.</p>
        ) : (
          <div className="space-y-4">
            {/* Overall progress bar */}
            <div className="p-3 rounded-xl bg-white/[0.01] border border-border/50">
              <div className="flex items-center justify-between text-[10px] mb-2">
                <span className="text-muted-foreground font-semibold">Goal Progress</span>
                <span className="text-foreground font-bold font-mono">
                  {(goal.created_at && (() => {
                    const yearsSinceCreation = new Date().getFullYear() - new Date(goal.created_at).getFullYear();
                    return Math.round((roadmap.filter(m => m.year <= yearsSinceCreation + 1).length / roadmap.length) * 100);
                  })()) || 0}%
                </span>
              </div>
              <div className="w-full h-1.5 bg-border rounded-full overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${Math.min(100, (goal.created_at ? roadmap.filter(m => m.year <= new Date().getFullYear() - new Date(goal.created_at).getFullYear() + 1).length : 0) / roadmap.length * 100)}%` }}
                  transition={{ duration: 1, ease: "easeOut" }}
                  className="h-full rounded-full bg-gradient-to-r from-primary to-success"
                />
              </div>
              <div className="flex items-center justify-between text-[9px] text-muted-foreground mt-1.5">
                <span>Start</span>
                <span>{roadmap.length} milestone{roadmap.length !== 1 ? "s" : ""}</span>
                <span>Target</span>
              </div>
            </div>
            {/* Timeline */}
            <div className="relative pl-8">
              <div className="absolute left-[11px] top-2 bottom-2 w-0.5 bg-border" />
              <div className="space-y-4">
                {roadmap.map((milestone, i) => {
                  const yearsSinceCreation = goal.created_at ? new Date().getFullYear() - new Date(goal.created_at).getFullYear() : 1;
                  const isAchieved = milestone.year <= yearsSinceCreation - 1;
                  const isCurrent = milestone.year === yearsSinceCreation || (milestone.year === yearsSinceCreation + 1 && yearsSinceCreation < 1);
                  const progressPct = Math.round(((i + 1) / roadmap.length) * 100);
                  return (
                    <motion.div key={milestone.id || i} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.08 }}
                      className="relative flex items-start gap-4">
                      <div className={clsx(
                        "absolute -left-8 w-6 h-6 rounded-full border-2 flex items-center justify-center bg-card transition-colors",
                        isAchieved ? "border-success" : isCurrent ? "border-primary" : "border-border"
                      )}>
                        <div className={clsx(
                          "w-2 h-2 rounded-full",
                          isAchieved ? "bg-success" : isCurrent ? "bg-primary" : "bg-border"
                        )} />
                      </div>
                      <div className={clsx(
                        "flex-1 min-w-0 rounded-xl border p-3 transition-all",
                        isAchieved ? "bg-success/5 border-success/20" : isCurrent ? "bg-primary/5 border-primary/20" : "bg-white/[0.01] border-border/50"
                      )}>
                        <div className="flex items-center gap-2 mb-1">
                          <p className="text-sm font-semibold text-foreground">{milestone.title}</p>
                          <span className={clsx("text-[10px] font-mono font-semibold", isAchieved ? "text-success" : "text-primary")}>
                            Year {milestone.year}
                          </span>
                          {isAchieved && <span className="px-1 py-0.5 text-[8px] font-bold rounded bg-success/10 border border-success/20 text-success">Achieved</span>}
                          {isCurrent && !isAchieved && <span className="px-1 py-0.5 text-[8px] font-bold rounded bg-primary/10 border border-primary/20 text-primary">In Progress</span>}
                        </div>
                        <p className="text-xs text-muted-foreground leading-relaxed">{milestone.description}</p>
                        <div className="mt-2 flex items-center gap-2">
                          <div className="flex-1 h-1 bg-border rounded-full overflow-hidden">
                            <div className="h-full rounded-full bg-gradient-to-r from-primary to-success" style={{ width: `${progressPct}%` }} />
                          </div>
                          <span className="text-[9px] font-mono text-muted-foreground">{progressPct}%</span>
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </Section>

      {/* Recommendations */}
      {recommendations.length > 0 && (
        <Section
          title="Recommendations"
          icon={<Zap size={14} className="text-primary" />}
          delay={0.72}
          explain={{
            title: "Recommendations",
            sections: [
              { title: "What This Means", content: "Actionable recommendations ranked by priority to help you achieve your goal.", icon: "lightbulb" },
              { title: "Why It Matters", content: "Prioritized recommendations help you focus on the most impactful actions first.", icon: "trending" },
              { title: "How It Is Calculated", content: "Recommendations are generated by analyzing gaps in your current plan vs optimal strategy.", icon: "chart" },
              { title: "How to Take Action", content: "Start with high-priority recommendations. Each one includes specific guidance on implementation.", icon: "check" },
            ]
          }}
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {recommendations.map((rec, i) => {
              const priorityColors: Record<string, string> = {
                high: "bg-primary/5 border-primary/20",
                medium: "bg-warning/5 border-warning/20",
                low: "bg-white/[0.02] border-border",
              };
              return (
                <motion.div key={rec.id || i} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}
                  className={clsx("p-4 rounded-xl border", priorityColors[rec.priority] || priorityColors.low)}>
                  <div className="flex items-center gap-2 mb-1.5">
                    <span className={clsx("px-1.5 py-0.5 text-[9px] font-bold rounded uppercase tracking-wider",
                      rec.priority === "high" ? "text-primary bg-primary/10" :
                      rec.priority === "medium" ? "text-warning bg-warning/10" :
                      "text-muted-foreground bg-white/5")}>{rec.priority}</span>
                    <p className="text-xs font-semibold text-foreground">{rec.title}</p>
                  </div>
                  <p className="text-[11px] text-muted-foreground leading-relaxed">{rec.description}</p>
                </motion.div>
              );
            })}
          </div>
        </Section>
      )}
    </PageContainer>
  );
}
