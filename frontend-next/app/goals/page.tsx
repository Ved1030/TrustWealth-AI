"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { clsx } from "clsx";
import {
  Target, Briefcase, ArrowRight, ArrowLeft, Check,
  Shield, Scale, TrendingUp, Home,
  GraduationCap, Heart, Plane, Car, Building2,
  Plus, BarChart3, ChevronDown,
  Lightbulb, AlertTriangle, Zap,
  Sliders, Calendar, Gauge, Wallet,
  Loader2, RefreshCw,
  AlertCircle, CheckCircle, LineChart, Info, X, Sparkles, Flag,
  Brain, Activity, PieChart, TrendingDown, Minus,
} from "lucide-react";
import {
  LineChart as RechartsLineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
  PieChart as RechartsPieChart, Pie, Cell, BarChart, Bar,
} from "recharts";
import { ChartCard } from "@/components/charts/ChartCard";
import type { ChartCardConfig, ChartCardPortfolio } from "@/components/charts/ChartCard";
import { useGoals } from "@/hooks/useGoals";
import { useGoalIntelligence, useGoalData } from "@/hooks/useGoalIntelligence";
import { useAuth } from "@/context/AuthContext";
import { PageContainer, SectionHeader } from "@/components/layout/PageContainer";
import {
  apiGetGoalProjections,
  apiGetGoalDashboard,
  apiRunWhatIf,
  apiRunAcceleration,
  apiMultiGoalOptimizer,
} from "@/services/goal";
import type {
  Goal, GoalDashboardData, GoalProjection,
  GoalFormData, ProfileFormData, RiskProfile as RiskProfileType,
  GoalPriority, WhatIfResult, AccelerationResult,
} from "@/types/goals";
import { ExplainButton } from "@/components/goals/ExplainButton";
import type { GoalAlert } from "@/types/goals-enhanced";

function formatIndian(n: number): string {
  return n.toLocaleString("en-IN", { maximumFractionDigits: 0 });
}

function formatCurrency(n: number): string {
  return "₹" + formatIndian(n);
}

function getScoreColor(score: number): string {
  if (score >= 80) return "text-success";
  if (score >= 50) return "text-warning";
  return "text-danger";
}

function getScoreBg(score: number): string {
  if (score >= 80) return "bg-success/10 border-success/20";
  if (score >= 50) return "bg-warning/10 border-warning/20";
  return "bg-danger/10 border-danger/20";
}

function getProgressColor(score: number): string {
  if (score >= 80) return "var(--success)";
  if (score >= 50) return "var(--warning)";
  return "var(--danger)";
}

function getSeverityConfig(severity: string) {
  switch (severity) {
    case "high": return { color: "text-danger", bg: "bg-danger/5", border: "border-danger/20", icon: AlertCircle };
    case "medium": return { color: "text-warning", bg: "bg-warning/5", border: "border-warning/20", icon: AlertTriangle };
    case "low": return { color: "text-success", bg: "bg-success/5", border: "border-success/20", icon: CheckCircle };
    default: return { color: "text-muted-foreground", bg: "bg-white/5", border: "border-border", icon: Info };
  }
}

function getGoalStatus(prob: number, gapPct?: number): { label: string; color: string } {
  if (prob >= 80) return { label: "On Track", color: "text-success bg-success/10 border-success/20" };
  if (prob >= 60) return { label: "Moderate Risk", color: "text-warning bg-warning/10 border-warning/20" };
  if (prob >= 40) return { label: "Needs Attention", color: "text-orange bg-orange/10 border-orange/20" };
  return { label: "Aggressive Savings Required", color: "text-danger bg-danger/10 border-danger/20" };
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

const GOAL_TEMPLATES = [
  { name: "Retirement", icon: Target },
  { name: "House", icon: Home },
  { name: "Education", icon: GraduationCap },
  { name: "Marriage", icon: Heart },
  { name: "Vacation", icon: Plane },
  { name: "Car", icon: Car },
  { name: "Business", icon: Building2 },
];

const RISK_OPTIONS: { value: RiskProfileType; label: string; desc: string; icon: typeof Shield; color: string }[] = [
  { value: "conservative", label: "Conservative", desc: "Focus on capital preservation with debt-heavy allocation. Lower returns but stable growth.", icon: Shield, color: "text-success" },
  { value: "moderate", label: "Moderate", desc: "Balanced mix of equity and debt for steady wealth creation with controlled risk.", icon: Scale, color: "text-warning" },
  { value: "aggressive", label: "Aggressive", desc: "Equity-heavy strategy targeting maximum long-term growth with higher volatility.", icon: TrendingUp, color: "text-danger" },
];

const INVESTMENT_EXPERIENCE = [
  { value: "beginner", label: "Beginner" },
  { value: "intermediate", label: "Intermediate" },
  { value: "advanced", label: "Advanced" },
];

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

function WealthProjectionChart({ projections, target }: { projections: GoalProjection[]; target: number }) {
  if (!projections || projections.length === 0) return null;
  const sorted = [...projections].sort((a, b) => a.projection_year - b.projection_year);
  const data = sorted.map(p => ({
    year: String(p.projection_year),
    Optimistic: p.optimistic,
    Realistic: p.realistic,
    Pessimistic: p.pessimistic,
    Required: p.required_value,
    "Inflation Adj.": p.inflation_adjusted,
  }));
  return (
    <div className="w-full">
      <ResponsiveContainer width="100%" height={280}>
        <RechartsLineChart data={data} margin={{ top: 10, right: 20, left: 20, bottom: 10 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" opacity={0.5} />
          <XAxis dataKey="year" tick={{ fill: "var(--muted-foreground)", fontSize: 10 }} tickLine={false} axisLine={{ stroke: "var(--border)" }} />
          <YAxis tick={{ fill: "var(--muted-foreground)", fontSize: 10 }} tickLine={false} axisLine={{ stroke: "var(--border)" }} tickFormatter={(v: number) => `₹${(v / 10000000).toFixed(1)}Cr`} />
          <Tooltip
            contentStyle={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: 8, fontSize: 11 }}
            formatter={(value: any, name: any) => [`₹${(value as number).toLocaleString("en-IN", { maximumFractionDigits: 0 })}`, name]}
            labelStyle={{ color: "var(--foreground)", fontWeight: 700, marginBottom: 4 }}
          />
          <Legend wrapperStyle={{ fontSize: 10, color: "var(--muted-foreground)" }} />
          <Line type="monotone" dataKey="Optimistic" stroke="#22c55e" strokeWidth={2} dot={false} />
          <Line type="monotone" dataKey="Realistic" stroke="#3b82f6" strokeWidth={2} dot={false} />
          <Line type="monotone" dataKey="Pessimistic" stroke="#ef4444" strokeWidth={2} dot={false} />
          <Line type="monotone" dataKey="Required" stroke="#a855f7" strokeWidth={2} strokeDasharray="5 5" dot={false} />
          <Line type="monotone" dataKey="Inflation Adj." stroke="#f59e0b" strokeWidth={2} strokeDasharray="5 5" dot={false} />
        </RechartsLineChart>
      </ResponsiveContainer>
    </div>
  );
}

const CHART_COLORS = ["var(--primary)", "var(--success)", "var(--warning)", "var(--danger)", "var(--cyan)", "var(--purple)", "var(--orange)"];

const PRIORITY_WEIGHTS: Record<string, number> = { critical: 1.0, important: 0.6, optional: 0.2 };

type AllocationMode = "target" | "sip" | "probability" | "priority";

const ALLOC_MODES: { key: AllocationMode; label: string }[] = [
  { key: "target", label: "By Target Amount" },
  { key: "sip", label: "By Required SIP" },
  { key: "probability", label: "By Success Probability" },
  { key: "priority", label: "By Priority" },
];

function GoalAllocationChart({ goals, goalDashboards }: { goals: Goal[]; goalDashboards: Map<string, GoalDashboardData> }) {
  const [mode, setMode] = useState<AllocationMode>("target");

  const totalTarget = goals.reduce((s, g) => s + g.target_amount, 0);
  const totalSip = goals.reduce((s, g) => s + (g.monthly_contribution ?? 0), 0);

  const getValue = (g: Goal): number => {
    switch (mode) {
      case "target": return g.target_amount;
      case "sip": return g.monthly_contribution ?? 0;
      case "probability": return goalDashboards.get(g.id)?.achievement_probability ?? 0;
      case "priority": {
        const w: Record<string, number> = { critical: 3, important: 2, optional: 1 };
        return w[g.priority] ?? 1;
      }
    }
  };

  const getLabel = (g: Goal): string => {
    switch (mode) {
      case "target": return g.name;
      case "sip": return g.name;
      case "probability": return g.name;
      case "priority": return g.priority.charAt(0).toUpperCase() + g.priority.slice(1);
    }
  };

  const data = goals.map(g => ({ name: getLabel(g), goalName: g.name, value: getValue(g), targetAmount: g.target_amount, currentAmount: g.current_amount ?? 0, priority: g.priority }));
  const totalValue = data.reduce((s, d) => s + d.value, 0);

  if (data.length === 0) return null;

  return (
    <div className="w-full">
      {/* View Switcher */}
      <div className="flex items-center gap-1 mb-3 bg-white/[0.03] rounded-lg p-0.5 border border-border/50">
        {ALLOC_MODES.map(m => (
          <button key={m.key} onClick={() => setMode(m.key)}
            className={clsx("flex-1 text-[9px] font-semibold py-1.5 px-2 rounded-md transition-all whitespace-nowrap",
              mode === m.key ? "bg-primary/20 text-primary shadow-sm" : "text-muted-foreground hover:text-foreground"
            )}>
            {m.label}
          </button>
        ))}
      </div>
      <div className="relative">
        <ResponsiveContainer width="100%" height={240}>
          <RechartsPieChart>
            <Pie data={data} cx="50%" cy="50%" innerRadius={65} outerRadius={90} paddingAngle={3} dataKey="value" stroke="none">
              {data.map((d, idx) => (
                <Cell key={d.goalName} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
              ))}
            </Pie>
            <Tooltip
              contentStyle={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: 8, fontSize: 11 }}
              formatter={(value: any, name: any) => {
                const pct = totalValue > 0 ? ((value as number) / totalValue * 100).toFixed(1) : "0";
                const item = data.find(d => d.name === name);
                const progress = item && item.targetAmount > 0 ? ((item.currentAmount / item.targetAmount) * 100).toFixed(0) : "0";
                return [
                  <div key="tooltip" className="space-y-1">
                    <p className="text-xs font-semibold text-foreground">{item?.goalName ?? name}</p>
                    <div className="grid grid-cols-2 gap-x-3 gap-y-0.5 text-[10px]">
                      <span className="text-muted-foreground">Target:</span>
                      <span className="text-foreground font-mono text-right">{formatCurrency(item?.targetAmount ?? 0)}</span>
                      <span className="text-muted-foreground">Allocation:</span>
                      <span className="text-foreground font-mono text-right">{pct}%</span>
                      <span className="text-muted-foreground">Progress:</span>
                      <span className="text-foreground font-mono text-right">{progress}%</span>
                    </div>
                  </div>,
                  null as any,
                ];
              }}
            />
          </RechartsPieChart>
        </ResponsiveContainer>
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
          <span className="text-lg font-bold text-foreground font-mono">{formatCurrency(totalTarget)}</span>
          <span className="text-[9px] text-muted-foreground">Total Goal Corpus</span>
        </div>
      </div>
      <div className="flex flex-col gap-2 px-2">
        {data.map((item, idx) => {
          const pct = totalValue > 0 ? ((item.value / totalValue) * 100).toFixed(0) : "0";
          const progress = item.targetAmount > 0 ? ((item.currentAmount / item.targetAmount) * 100).toFixed(0) : "0";
          return (
            <div key={item.goalName} className="flex items-center justify-between text-[11px]">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: CHART_COLORS[idx % CHART_COLORS.length] }} />
                <span className="text-foreground font-medium">{mode === "priority" ? item.name : item.goalName}</span>
                {mode === "priority" && <span className="text-[9px] text-muted-foreground">({item.name})</span>}
              </div>
              <div className="flex items-center gap-3">
                <span className="text-muted-foreground">{pct}%</span>
                <span className={clsx("text-foreground font-mono font-semibold w-20 text-right",
                  mode === "probability" && getScoreColor(item.value)
                )}>
                  {mode === "probability" ? `${Math.round(item.value)}%` : mode === "priority" ? item.name : formatCurrency(item.value)}
                </span>
              </div>
            </div>
          );
        })}
        <div className="flex items-center justify-between pt-1 border-t border-border/50 mt-1">
          <span className="text-[10px] text-muted-foreground">{goals.length} Active Goal{goals.length !== 1 ? "s" : ""}</span>
          {mode === "probability" && (
            <span className="text-[10px] text-muted-foreground">Avg: {Math.round(data.reduce((s, d) => s + d.value, 0) / Math.max(data.length, 1))}%</span>
          )}
        </div>
      </div>
    </div>
  );
}

function WealthMilestoneTimeline({ goals, goalDashboards }: { goals: Goal[]; goalDashboards: Map<string, GoalDashboardData> }) {
  const sorted = [...goals].sort((a, b) => new Date(a.target_date).getTime() - new Date(b.target_date).getTime());
  if (sorted.length === 0) return null;
  const currentYear = new Date().getFullYear();
  const milestones = sorted.map(g => ({
    year: new Date(g.target_date).getFullYear(),
    title: g.name,
    target: formatCurrency(g.target_amount),
    prob: goalDashboards.get(g.id)?.achievement_probability ?? 0,
    id: g.id,
  }));
  return (
    <div className="w-full space-y-0">
      <div className="relative py-4">
        <div className="absolute left-4 top-0 bottom-0 w-0.5 bg-gradient-to-b from-primary via-success to-warning opacity-30" />
        <div className="relative pl-10 pb-4">
          <div className="absolute left-2.5 top-1 w-3 h-3 rounded-full bg-primary border-2 border-card z-10" />
          <span className="text-[10px] font-bold text-primary">Now · {currentYear}</span>
          <p className="text-[10px] text-muted-foreground">Present Day — Portfolio Active</p>
        </div>
        {milestones.map((m, i) => {
          const probColor = m.prob >= 80 ? "text-success" : m.prob >= 50 ? "text-warning" : "text-danger";
          const dotColor = m.prob >= 80 ? "bg-success" : m.prob >= 50 ? "bg-warning" : "bg-danger";
          const isLast = i === milestones.length - 1;
          return (
            <div key={m.id} className="relative pl-10 pb-4 last:pb-0">
              <div className={`absolute left-2.5 top-1 w-3 h-3 rounded-full ${dotColor} border-2 border-card z-10`} />
              <div className="rounded-lg border border-border/50 bg-white/[0.02] p-2.5 hover:bg-white/[0.04] transition-colors">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold text-foreground">{m.year} · {m.title}</span>
                  <span className={`text-[10px] font-mono font-bold ${probColor}`}>{Math.round(m.prob)}%</span>
                </div>
                <div className="flex items-center justify-between mt-0.5">
                  <span className="text-[10px] text-muted-foreground">Target: {m.target}</span>
                  <span className="text-[9px] text-muted-foreground">Complete</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function SIPDistribution({ goals }: { goals: Goal[] }) {
  const totalSip = goals.reduce((s, g) => s + g.monthly_contribution, 0);
  if (goals.length === 0) return null;
  return (
    <div className="w-full space-y-3">
      <div className="flex h-7 rounded-lg overflow-hidden">
        {goals.map((g, i) => {
          const pct = totalSip > 0 ? (g.monthly_contribution / totalSip) * 100 : 0;
          if (pct < 1) return null;
          return (
            <div
              key={g.id}
              className="flex items-center justify-center text-[8px] font-bold text-white"
              style={{ width: `${pct}%`, backgroundColor: CHART_COLORS[i % CHART_COLORS.length] }}
            >
              {pct >= 10 ? `${Math.round(pct)}%` : null}
            </div>
          );
        })}
      </div>
      <div className="space-y-2">
        {goals.map((g, i) => {
          const pct = totalSip > 0 ? ((g.monthly_contribution / totalSip) * 100).toFixed(0) : "0";
          return (
            <div key={g.id} className="flex items-center justify-between text-[11px]">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: CHART_COLORS[i % CHART_COLORS.length] }} />
                <span className="text-foreground font-medium">{g.name}</span>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-muted-foreground">{pct}%</span>
                <span className="text-foreground font-mono font-semibold w-20 text-right">{formatCurrency(g.monthly_contribution)}/mo</span>
              </div>
            </div>
          );
        })}
        {totalSip > 0 && (
          <div className="flex items-center justify-between text-[11px] pt-1 border-t border-border/50">
            <span className="text-muted-foreground font-semibold">Total SIP</span>
            <span className="text-foreground font-mono font-bold">{formatCurrency(totalSip)}/mo</span>
          </div>
        )}
      </div>
    </div>
  );
}

function ProbChart({ data }: { data: { name: string; prob: number }[] }) {
  if (data.length === 0) return null;
  return (
    <div className="w-full">
      <ResponsiveContainer width="100%" height={220}>
        <BarChart data={data} margin={{ top: 10, right: 10, left: 10, bottom: 10 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" opacity={0.4} />
          <XAxis dataKey="name" tick={{ fill: "var(--muted-foreground)", fontSize: 9 }} tickLine={false} axisLine={{ stroke: "var(--border)" }} />
          <YAxis domain={[0, 100]} tick={{ fill: "var(--muted-foreground)", fontSize: 9 }} tickLine={false} axisLine={{ stroke: "var(--border)" }}
            tickFormatter={(v: number) => `${v}%`} />
          <Tooltip contentStyle={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: 8, fontSize: 11 }}
            formatter={(value: any) => [`${value}%`, "Probability"]} />
          <Bar dataKey="prob" radius={[4, 4, 0, 0]}>
            {data.map((d, idx) => (
              <Cell key={idx} fill={d.prob >= 80 ? "var(--success)" : d.prob >= 50 ? "var(--warning)" : "var(--danger)"} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

function LoadingSkeleton() {
  return (
    <PageContainer>
      {[1, 2, 3].map(i => (
        <div key={i} className="rounded-2xl border border-border bg-card/40 p-6 animate-pulse">
          <div className="h-4 w-32 bg-border rounded mb-4" />
          <div className="space-y-2">
            <div className="h-3 w-full bg-border rounded" />
            <div className="h-3 w-3/4 bg-border rounded" />
          </div>
        </div>
      ))}
    </PageContainer>
  );
}

function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <PageContainer>
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="flex flex-col items-center justify-center py-16 px-6 rounded-2xl border border-danger/10 glass bg-danger/5"
      >
        <div className="w-16 h-16 rounded-2xl flex items-center justify-center mb-4 border border-danger/20 bg-danger/10">
          <AlertCircle size={28} className="text-danger" />
        </div>
        <h3 className="text-lg font-bold text-foreground mb-2">Something went wrong</h3>
        <p className="text-sm text-muted-foreground text-center max-w-md mb-6">{message}</p>
        <button
          onClick={onRetry}
          className="px-5 py-2.5 rounded-xl text-sm font-semibold border border-danger/20 bg-danger/10 text-danger hover:shadow-[0_0_20px_rgba(255,77,77,0.1)] transition-all"
        >
          Try Again
        </button>
      </motion.div>
    </PageContainer>
  );
}

function NoPortfolioState() {
  const router = useRouter();
  return (
    <PageContainer>
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col items-center justify-center py-20 px-6"
      >
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: "spring", stiffness: 200, damping: 15, delay: 0.1 }}
          className="w-20 h-20 rounded-2xl bg-primary/5 border border-primary/10 flex items-center justify-center mb-6"
        >
          <Briefcase size={36} className="text-primary" />
        </motion.div>
        <h2 className="text-xl font-bold text-foreground mb-2">Build Your Portfolio First</h2>
        <p className="text-sm text-muted-foreground text-center max-w-md mb-8 leading-relaxed">
          AI Wealth Planning requires portfolio data before creating goals.
          Upload or add your holdings to get started.
        </p>
        <button
          onClick={() => router.push("/portfolio")}
          className="h-12 px-8 rounded-xl bg-gradient-to-r from-primary to-success text-primary-foreground text-sm font-semibold hover:shadow-[0_0_25px_rgba(0,255,136,0.4)] transition-all flex items-center gap-2"
        >
          <ArrowRight size={16} />
          Go To Portfolio
        </button>
      </motion.div>
    </PageContainer>
  );
}

function AlertCenter({ alerts }: { alerts: GoalAlert[] }) {
  if (alerts.length === 0) return null;

  const activeAlerts = alerts.filter(a => !a.is_dismissed);
  if (activeAlerts.length === 0) return null;

  const severityIcon = {
    high: AlertCircle,
    medium: AlertTriangle,
    low: Info,
  };

  const severityStyle = {
    high: "border-danger/20 bg-danger/5",
    medium: "border-warning/20 bg-warning/5",
    low: "border-cyan/20 bg-cyan/5",
  };

  const severityText = {
    high: "text-danger",
    medium: "text-warning",
    low: "text-cyan",
  };

  return (
    <div className="space-y-2">
      {activeAlerts.slice(0, 5).map((alert) => {
        const Icon = severityIcon[alert.severity] || Info;
        return (
          <motion.div
            key={alert.id}
            initial={{ opacity: 0, x: -8 }}
            animate={{ opacity: 1, x: 0 }}
            className={clsx("p-3 rounded-xl border flex items-start gap-3", severityStyle[alert.severity])}
          >
            <Icon size={14} className={clsx("shrink-0 mt-0.5", severityText[alert.severity])} />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span className={clsx("text-[9px] font-bold uppercase tracking-wider", severityText[alert.severity])}>
                  {alert.severity}
                </span>
                <p className="text-xs font-semibold text-foreground">{alert.title}</p>
              </div>
              <p className="text-[10px] text-muted-foreground mt-0.5">{alert.description}</p>
              {alert.suggested_action && (
                <p className="text-[10px] text-primary font-semibold mt-1">{alert.suggested_action}</p>
              )}
            </div>
          </motion.div>
        );
      })}
    </div>
  );
}

export default function GoalsPage() {
  const { user } = useAuth();
  const userId = String(user?.id || "");
  const router = useRouter();

  const {
    goals, profile, overview,
    loading, error, hasGoals, insights,
    healthScores, riskAnalyses, roadmaps,
    refresh, saveProfile, createGoal,
    hasPortfolio,
    multiOptimize,
  } = useGoals();

  const { freedomScore, successScore, monthlyGap, coachSummary, loading: intelLoading, refresh: intelRefresh } = useGoalIntelligence(userId, goals);
  const { alerts, dismissAlert, markAlertRead } = useGoalData(userId);

  const [hasPortfolioState, setHasPortfolioState] = useState<boolean | null>(null);
  const [checkingPortfolio, setCheckingPortfolio] = useState(true);
  const [pageError, setPageError] = useState<string | null>(null);

  useEffect(() => {
    if (!userId) return;
    setCheckingPortfolio(true);
    setPageError(null);
    hasPortfolio()
      .then(result => setHasPortfolioState(result))
      .catch(() => setHasPortfolioState(false))
      .finally(() => setCheckingPortfolio(false));
  }, [userId, hasPortfolio]);

  useEffect(() => {
    if (error) setPageError(error);
  }, [error]);

  const handleRetry = useCallback(() => {
    setPageError(null);
    refresh();
  }, [refresh]);

  const [wizardStep, setWizardStep] = useState(() => {
    if (!profile) return 0;
    if (!profile.risk_profile) return 1;
    return 2;
  });

  const [profileForm, setProfileForm] = useState<ProfileFormData>({
    age: profile?.age || 30,
    monthly_salary: profile?.monthly_salary || 0,
    other_income: profile?.other_income || 0,
    monthly_expenses: profile?.monthly_expenses || 0,
    emergency_fund: profile?.emergency_fund || 0,
    dependents: profile?.dependents || 0,
    loan_amount: profile?.loan_amount || 0,
    investment_experience: profile?.investment_experience || "beginner",
    risk_profile: profile?.risk_profile || "moderate",
  });

  const [selectedRisk, setSelectedRisk] = useState<RiskProfileType>(profile?.risk_profile || "moderate");
  const [goalForm, setGoalForm] = useState<GoalFormData>({
    name: "", target_amount: 0, target_date: "",
    category: "long_term", monthly_contribution: 0,
    current_amount: 0, priority: "important", risk_profile: "moderate",
  });
  const [savingProfile, setSavingProfile] = useState(false);
  const [creatingGoal, setCreatingGoal] = useState(false);
  const [creationSuccess, setCreationSuccess] = useState(false);
  const [showNewGoalForm, setShowNewGoalForm] = useState(false);
  const [profileErrors, setProfileErrors] = useState<string[]>([]);
  const [goalErrors, setGoalErrors] = useState<string[]>([]);

  const [selectedGoalId, setSelectedGoalId] = useState<string | null>(null);
  const [goalDashboards, setGoalDashboards] = useState<Map<string, GoalDashboardData>>(new Map());
  const [goalProjections, setGoalProjections] = useState<Map<string, GoalProjection[]>>(new Map());
  const [loadingDashboard, setLoadingDashboard] = useState(false);

  const [whatIfGoalId, setWhatIfGoalId] = useState<string | null>(null);
  const [whatIfParams, setWhatIfParams] = useState({ monthly_sip: 0, target_amount: 0, target_date: "" });
  const [whatIfResult, setWhatIfResult] = useState<WhatIfResult | null>(null);
  const [whatIfLoading, setWhatIfLoading] = useState(false);

  const [accelGoalId, setAccelGoalId] = useState<string | null>(null);
  const [accelExtraSip, setAccelExtraSip] = useState(5000);
  const [accelResult, setAccelResult] = useState<AccelerationResult | null>(null);
  const [accelLoading, setAccelLoading] = useState(false);

  const [multiOptimizer, setMultiOptimizer] = useState<any>(null);
  const [loadingMulti, setLoadingMulti] = useState(false);

  const selectedGoal = goals.find(g => g.id === selectedGoalId) || goals[0] || null;
  const selectedDashboard = selectedGoalId ? goalDashboards.get(selectedGoalId) : null;

  useEffect(() => {
    if (goals.length > 0 && !selectedGoalId) {
      setSelectedGoalId(goals[0].id);
    }
  }, [goals, selectedGoalId]);

  useEffect(() => {
    if (!userId || goals.length === 0) return;
    const loadAllDashboards = async () => {
      setLoadingDashboard(true);
      if (process.env.NODE_ENV === 'development') console.log('[GoalDashboard] Loading dashboards for', goals.length, 'goals');
      const results = await Promise.allSettled(goals.map(g =>
        Promise.all([
          apiGetGoalDashboard(g.id, userId),
          apiGetGoalProjections(g.id),
        ])
      ));
      const newDashboards = new Map(goalDashboards);
      const newProjections = new Map(goalProjections);
      results.forEach((r, i) => {
        if (r.status === "fulfilled") {
          const [dash, proj] = r.value;
          if (dash) {
            if (process.env.NODE_ENV === 'development') console.log(`[GoalDashboard] Dashboard for ${goals[i].name}:`, dash);
            newDashboards.set(goals[i].id, dash);
          }
          if (proj) newProjections.set(goals[i].id, proj);
        } else {
          if (process.env.NODE_ENV === 'development') console.warn(`[GoalDashboard] Failed for ${goals[i]?.name}:`, r.reason);
        }
      });
      setGoalDashboards(newDashboards);
      setGoalProjections(newProjections);
      setLoadingDashboard(false);
    };
    loadAllDashboards();
  }, [goals.length, userId]);

  useEffect(() => {
    if (!userId || goals.length === 0) return;
    setLoadingMulti(true);
    multiOptimize()
      .then(result => {
        if (process.env.NODE_ENV === 'development') console.log('[GoalDashboard] Multi-optimizer result:', result);
        setMultiOptimizer(result);
      })
      .catch(() => setMultiOptimizer(null))
      .finally(() => setLoadingMulti(false));
  }, [userId, goals.length, multiOptimize]);

  const handleSaveProfile = async () => {
    const errs: string[] = [];
    if (!profileForm.age || profileForm.age < 18) errs.push("Age must be 18 or above");
    if (profileForm.monthly_salary <= 0) errs.push("Monthly salary is required");
    if (profileForm.monthly_expenses <= 0) errs.push("Monthly expenses is required");
    setProfileErrors(errs);
    if (errs.length > 0) return;
    setSavingProfile(true);
    try {
      await saveProfile({ ...profileForm, risk_profile: selectedRisk });
      setWizardStep(2);
    } catch (e: any) {
      setProfileErrors([e?.message || "Failed to save profile"]);
    }
    setSavingProfile(false);
  };

  const handleCreateGoal = async () => {
    const errs: string[] = [];
    if (!goalForm.name.trim()) errs.push("Goal name is required");
    if (goalForm.target_amount <= 0) errs.push("Target amount must be greater than 0");
    if (!goalForm.target_date) errs.push("Target date is required");
    if (goalForm.monthly_contribution <= 0) errs.push("Monthly contribution is required");
    setGoalErrors(errs);
    if (errs.length > 0) return;
    setCreatingGoal(true);
    try {
      await createGoal({ ...goalForm, risk_profile: selectedRisk });
      setCreationSuccess(true);
      setTimeout(() => { setCreationSuccess(false); setWizardStep(3); }, 2000);
    } catch (e: any) {
      setGoalErrors([e?.message || "Failed to create goal"]);
    }
    setCreatingGoal(false);
  };

  const handleWhatIf = async (goalId: string) => {
    if (!userId) return;
    setWhatIfLoading(true);
    try {
      const result = await apiRunWhatIf(goalId, userId, whatIfParams);
      setWhatIfResult(result);
    } catch (e) {
      console.error("What-if failed:", e);
    }
    setWhatIfLoading(false);
  };

  const handleAcceleration = async (goalId: string) => {
    if (!userId) return;
    setAccelLoading(true);
    try {
      const result = await apiRunAcceleration(goalId, userId, accelExtraSip);
      setAccelResult(result);
    } catch (e) {
      console.error("Acceleration failed:", e);
    }
    setAccelLoading(false);
  };

  const computePriorityScore = useCallback((g: Goal) => {
    const maxTarget = Math.max(...goals.map(x => x.target_amount), 1);
    const targetWeight = g.target_amount / maxTarget;
    const now = new Date();
    const targetDate = new Date(g.target_date);
    const yearsRemaining = Math.max(0.5, (targetDate.getTime() - now.getTime()) / (365.25 * 24 * 60 * 60 * 1000));
    const timeUrgency = 1 / yearsRemaining;
    const dash = goalDashboards.get(g.id);
    const shortfallPct = dash?.goal_gap_percentage ?? 50;
    const userPriority = PRIORITY_WEIGHTS[g.priority] || 0.5;
    return (targetWeight * 0.25 + timeUrgency * 0.35 + (shortfallPct / 100) * 0.25 + userPriority * 0.15) * 100;
  }, [goals, goalDashboards]);

  if (checkingPortfolio || loading) return <LoadingSkeleton />;
  if (pageError && goals.length === 0) return <ErrorState message={pageError} onRetry={handleRetry} />;
  if (hasPortfolioState === false) return <NoPortfolioState />;

  if (!hasGoals) {
    if (creationSuccess) {
      return (
        <PageContainer>
          <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }}
            className="flex flex-col items-center justify-center py-24"
          >
            <motion.div initial={{ scale: 0 }} animate={{ scale: 1, rotate: [0, 10, -10, 0] }}
              transition={{ type: "spring", stiffness: 200, damping: 15, delay: 0.2 }}
              className="w-24 h-24 rounded-full bg-success/10 border border-success/20 flex items-center justify-center mb-6"
            >
              <CheckCircle size={48} className="text-success" />
            </motion.div>
            <motion.h2 initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}
              className="text-2xl font-bold text-foreground mb-2">Goal Created Successfully!</motion.h2>
            <motion.p initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}
              className="text-sm text-muted-foreground">Your AI Wealth Engine is now analyzing and optimizing your plan...</motion.p>
          </motion.div>
        </PageContainer>
      );
    }

    return (
      <PageContainer>
        <SectionHeader title="AI Wealth Journey Engine" description="Set up your financial goals with AI-powered guidance"
          icon={<Target size={20} className="text-primary" />} />
        <div className="max-w-2xl mx-auto">
          <div className="flex items-center justify-center gap-2 mb-8">
            {[0, 1, 2].map(step => (
              <div key={step} className="flex items-center gap-2">
                <div className={clsx(
                  "w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold border transition-all",
                  wizardStep > step ? "bg-success/10 border-success/20 text-success" :
                  wizardStep === step ? "bg-primary/10 border-primary/20 text-primary" :
                  "bg-card border-border text-muted-foreground"
                )}>
                  {wizardStep > step ? <Check size={14} /> : step + 1}
                </div>
                {step < 2 && <div className={clsx("w-12 h-0.5", wizardStep > step ? "bg-success" : "bg-border")} />}
              </div>
            ))}
          </div>

          <AnimatePresence mode="wait">
            {wizardStep === 0 && (
              <motion.div key="step1" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-5">
                <div className="text-center mb-6">
                  <h2 className="text-lg font-bold text-foreground">Personal Profile</h2>
                  <p className="text-xs text-muted-foreground mt-1">Tell us about yourself for personalized planning</p>
                </div>
                {profileErrors.length > 0 && (
                  <div className="rounded-xl bg-danger/5 border border-danger/10 p-3">
                    {profileErrors.map((e, i) => (<p key={i} className="text-xs text-danger flex items-center gap-1.5"><AlertCircle size={12} />{e}</p>))}
                  </div>
                )}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-[11px] font-semibold text-muted uppercase tracking-wider mb-1.5 block">Age</label>
                    <input type="number" min={18} max={100} value={profileForm.age}
                      onChange={e => setProfileForm(p => ({ ...p, age: parseInt(e.target.value) || 0 }))}
                      className="w-full h-11 px-4 rounded-xl bg-card border border-border text-sm text-foreground focus:border-primary/40 focus:outline-none transition-colors" />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-muted uppercase tracking-wider mb-1.5 block">Dependents</label>
                    <input type="number" min={0} max={20} value={profileForm.dependents}
                      onChange={e => setProfileForm(p => ({ ...p, dependents: parseInt(e.target.value) || 0 }))}
                      className="w-full h-11 px-4 rounded-xl bg-card border border-border text-sm text-foreground focus:border-primary/40 focus:outline-none transition-colors" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-[11px] font-semibold text-muted uppercase tracking-wider mb-1.5 block">Monthly Salary (₹)</label>
                    <input type="number" min={0} value={profileForm.monthly_salary}
                      onChange={e => setProfileForm(p => ({ ...p, monthly_salary: parseInt(e.target.value) || 0 }))}
                      className="w-full h-11 px-4 rounded-xl bg-card border border-border text-sm text-foreground focus:border-primary/40 focus:outline-none transition-colors" />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-muted uppercase tracking-wider mb-1.5 block">Other Income (₹)</label>
                    <input type="number" min={0} value={profileForm.other_income}
                      onChange={e => setProfileForm(p => ({ ...p, other_income: parseInt(e.target.value) || 0 }))}
                      className="w-full h-11 px-4 rounded-xl bg-card border border-border text-sm text-foreground focus:border-primary/40 focus:outline-none transition-colors" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-[11px] font-semibold text-muted uppercase tracking-wider mb-1.5 block">Monthly Expenses (₹)</label>
                    <input type="number" min={0} value={profileForm.monthly_expenses}
                      onChange={e => setProfileForm(p => ({ ...p, monthly_expenses: parseInt(e.target.value) || 0 }))}
                      className="w-full h-11 px-4 rounded-xl bg-card border border-border text-sm text-foreground focus:border-primary/40 focus:outline-none transition-colors" />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-muted uppercase tracking-wider mb-1.5 block">Emergency Fund (₹)</label>
                    <input type="number" min={0} value={profileForm.emergency_fund}
                      onChange={e => setProfileForm(p => ({ ...p, emergency_fund: parseInt(e.target.value) || 0 }))}
                      className="w-full h-11 px-4 rounded-xl bg-card border border-border text-sm text-foreground focus:border-primary/40 focus:outline-none transition-colors" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-[11px] font-semibold text-muted uppercase tracking-wider mb-1.5 block">Loan Amount (₹)</label>
                    <input type="number" min={0} value={profileForm.loan_amount}
                      onChange={e => setProfileForm(p => ({ ...p, loan_amount: parseInt(e.target.value) || 0 }))}
                      className="w-full h-11 px-4 rounded-xl bg-card border border-border text-sm text-foreground focus:border-primary/40 focus:outline-none transition-colors" />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-muted uppercase tracking-wider mb-1.5 block">Investment Experience</label>
                    <select value={profileForm.investment_experience}
                      onChange={e => setProfileForm(p => ({ ...p, investment_experience: e.target.value }))}
                      className="w-full h-11 px-4 rounded-xl bg-card border border-border text-sm text-foreground focus:border-primary/40 focus:outline-none transition-colors">
                      {INVESTMENT_EXPERIENCE.map(exp => (<option key={exp.value} value={exp.value}>{exp.label}</option>))}
                    </select>
                  </div>
                </div>
                <div className="flex justify-end pt-2">
                  <button onClick={handleSaveProfile} disabled={savingProfile}
                    className="h-11 px-6 rounded-xl bg-gradient-to-r from-primary to-success text-primary-foreground text-sm font-semibold hover:shadow-[0_0_20px_rgba(0,255,136,0.3)] transition-all flex items-center gap-2 disabled:opacity-50">
                    {savingProfile ? <Loader2 size={16} className="animate-spin" /> : <ArrowRight size={16} />}
                    {savingProfile ? "Saving..." : "Continue"}
                  </button>
                </div>
              </motion.div>
            )}

            {wizardStep === 1 && (
              <motion.div key="step2" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-5">
                <div className="text-center mb-6">
                  <h2 className="text-lg font-bold text-foreground">Risk Profile</h2>
                  <p className="text-xs text-muted-foreground mt-1">Choose your investment risk tolerance</p>
                </div>
                <div className="space-y-3">
                  {RISK_OPTIONS.map(risk => {
                    const Icon = risk.icon;
                    const selected = selectedRisk === risk.value;
                    return (
                      <button key={risk.value} onClick={() => setSelectedRisk(risk.value)}
                        className={clsx("w-full text-left p-4 rounded-xl border transition-all duration-200", selected ? "border-primary/40 bg-primary/5 shadow-[0_0_20px_rgba(0,229,255,0.03)]" : "border-border bg-card hover:border-border/80")}>
                        <div className="flex items-start gap-4">
                          <div className={clsx("w-12 h-12 rounded-xl flex items-center justify-center border shrink-0", selected ? "bg-primary/10 border-primary/20" : "bg-white/[0.03] border-border")}>
                            <Icon size={22} className={risk.color} />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-bold text-foreground">{risk.label}</span>
                              {selected && <Check size={14} className="text-primary shrink-0" />}
                            </div>
                            <p className="text-xs text-muted-foreground mt-1 leading-relaxed">{risk.desc}</p>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
                <div className="flex justify-between pt-2">
                  <button onClick={() => setWizardStep(0)}
                    className="h-11 px-6 rounded-xl bg-card border border-border text-foreground text-sm font-semibold hover:bg-elevated transition-all flex items-center gap-2">
                    <ArrowLeft size={16} /> Back
                  </button>
                  <button onClick={() => setWizardStep(2)}
                    className="h-11 px-6 rounded-xl bg-gradient-to-r from-primary to-success text-primary-foreground text-sm font-semibold hover:shadow-[0_0_20px_rgba(0,255,136,0.3)] transition-all flex items-center gap-2">
                    Continue <ArrowRight size={16} />
                  </button>
                </div>
              </motion.div>
            )}

            {wizardStep === 2 && (
              <motion.div key="step3" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-5">
                <div className="text-center mb-6">
                  <h2 className="text-lg font-bold text-foreground">Goal Details</h2>
                  <p className="text-xs text-muted-foreground mt-1">Define your financial goal</p>
                </div>
                {goalErrors.length > 0 && (
                  <div className="rounded-xl bg-danger/5 border border-danger/10 p-3">
                    {goalErrors.map((e, i) => (<p key={i} className="text-xs text-danger flex items-center gap-1.5"><AlertCircle size={12} />{e}</p>))}
                  </div>
                )}
                <div>
                  <label className="text-[11px] font-semibold text-muted uppercase tracking-wider mb-1.5 block">Goal Name</label>
                  <input value={goalForm.name} onChange={e => setGoalForm(f => ({ ...f, name: e.target.value }))}
                    placeholder="e.g., Retirement Corpus"
                    className="w-full h-11 px-4 rounded-xl bg-card border border-border text-sm text-foreground focus:border-primary/40 focus:outline-none transition-colors" />
                  <div className="flex flex-wrap gap-2 mt-2">
                    {GOAL_TEMPLATES.map(t => {
                      const Icon = t.icon;
                      return (
                        <button key={t.name} onClick={() => setGoalForm(f => ({ ...f, name: t.name }))}
                          className="px-3 py-1.5 rounded-lg text-[10px] font-semibold border border-border bg-card text-muted-foreground hover:text-foreground hover:border-border/80 transition-all flex items-center gap-1">
                          <Icon size={10} /> {t.name}
                        </button>
                      );
                    })}
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="text-[11px] font-semibold text-muted uppercase tracking-wider mb-1.5 block">Category</label>
                    <select value={goalForm.category} onChange={e => setGoalForm(f => ({ ...f, category: e.target.value }))}
                      className="w-full h-11 px-4 rounded-xl bg-card border border-border text-sm text-foreground focus:border-primary/40 focus:outline-none transition-colors">
                      <option value="short_term">Short Term</option>
                      <option value="mid_term">Mid Term</option>
                      <option value="long_term">Long Term</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-muted uppercase tracking-wider mb-1.5 block">Priority</label>
                    <select value={goalForm.priority} onChange={e => setGoalForm(f => ({ ...f, priority: e.target.value as GoalPriority }))}
                      className="w-full h-11 px-4 rounded-xl bg-card border border-border text-sm text-foreground focus:border-primary/40 focus:outline-none transition-colors">
                      <option value="critical">Critical</option>
                      <option value="important">Important</option>
                      <option value="optional">Optional</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-muted uppercase tracking-wider mb-1.5 block">Risk Profile</label>
                    <select value={selectedRisk} onChange={e => setSelectedRisk(e.target.value as RiskProfileType)}
                      className="w-full h-11 px-4 rounded-xl bg-card border border-border text-sm text-foreground focus:border-primary/40 focus:outline-none transition-colors">
                      {RISK_OPTIONS.map(r => (<option key={r.value} value={r.value}>{r.label}</option>))}
                    </select>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-[11px] font-semibold text-muted uppercase tracking-wider mb-1.5 block">Target Amount (₹)</label>
                    <input type="number" min={0} value={goalForm.target_amount}
                      onChange={e => setGoalForm(f => ({ ...f, target_amount: parseInt(e.target.value) || 0 }))}
                      className="w-full h-11 px-4 rounded-xl bg-card border border-border text-sm text-foreground focus:border-primary/40 focus:outline-none transition-colors" />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-muted uppercase tracking-wider mb-1.5 block">Target Date</label>
                    <input type="date" value={goalForm.target_date}
                      onChange={e => setGoalForm(f => ({ ...f, target_date: e.target.value }))}
                      className="w-full h-11 px-4 rounded-xl bg-card border border-border text-sm text-foreground focus:border-primary/40 focus:outline-none transition-colors" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-[11px] font-semibold text-muted uppercase tracking-wider mb-1.5 block">Current Savings (₹)</label>
                    <input type="number" min={0} value={goalForm.current_amount}
                      onChange={e => setGoalForm(f => ({ ...f, current_amount: parseInt(e.target.value) || 0 }))}
                      className="w-full h-11 px-4 rounded-xl bg-card border border-border text-sm text-foreground focus:border-primary/40 focus:outline-none transition-colors" />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-muted uppercase tracking-wider mb-1.5 block">Monthly Contribution (₹)</label>
                    <input type="number" min={0} value={goalForm.monthly_contribution}
                      onChange={e => setGoalForm(f => ({ ...f, monthly_contribution: parseInt(e.target.value) || 0 }))}
                      className="w-full h-11 px-4 rounded-xl bg-card border border-border text-sm text-foreground focus:border-primary/40 focus:outline-none transition-colors" />
                  </div>
                </div>
                <div className="flex justify-between pt-2">
                  <button onClick={() => setWizardStep(1)}
                    className="h-11 px-6 rounded-xl bg-card border border-border text-foreground text-sm font-semibold hover:bg-elevated transition-all flex items-center gap-2">
                    <ArrowLeft size={16} /> Back
                  </button>
                  <button onClick={handleCreateGoal} disabled={creatingGoal}
                    className="h-11 px-6 rounded-xl bg-gradient-to-r from-primary to-success text-primary-foreground text-sm font-semibold hover:shadow-[0_0_20px_rgba(0,255,136,0.3)] transition-all flex items-center gap-2 disabled:opacity-50">
                    {creatingGoal ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} />}
                    {creatingGoal ? "Creating..." : "Create Goal"}
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </PageContainer>
    );
  }

  const overviewCards = overview;
  const sortedGoals = [...goals].sort((a, b) => computePriorityScore(b) - computePriorityScore(a));

  return (
    <PageContainer>
      <SectionHeader
        title="AI Wealth Planning Engine"
        description="AI-powered financial planning, forecasting, and goal optimization"
        icon={<Brain size={20} className="text-primary" />}
        action={
          <button
            onClick={() => {
              setGoalForm({ name: "", target_amount: 0, target_date: "", category: "long_term", monthly_contribution: 0, current_amount: 0, priority: "important", risk_profile: "moderate" });
              setGoalErrors([]);
              setShowNewGoalForm(true);
            }}
            className="h-10 px-4 rounded-xl bg-gradient-to-r from-primary to-success text-primary-foreground text-xs font-semibold hover:shadow-[0_0_20px rgba(0,255,136,0.3)] transition-all flex items-center gap-1.5"
          >
            <Plus size={14} /> New Goal
          </button>
        }
      />

      {/* ===================================================== */}
      {/* SECTION: AI GOAL INTELLIGENCE DASHBOARD */}
      {/* ===================================================== */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Financial Freedom Score */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className="card-metric group relative overflow-hidden rounded-2xl border border-border glass p-4 hover:shadow-[0_0_30px_rgba(0,229,255,0.03)] transition-all duration-300"
        >
          <div className="absolute -bottom-10 -right-10 w-28 h-28 rounded-full opacity-[0.03] blur-3xl pointer-events-none bg-success" />
          <div className="flex items-start justify-between mb-3">
            <h3 className="text-[10px] font-semibold text-muted uppercase tracking-wider">Financial Freedom Score</h3>
            <div className="w-8 h-8 rounded-lg flex items-center justify-center bg-white/[0.03] border border-border shrink-0">
              <Zap size={14} className="text-success" />
            </div>
          </div>
          {intelLoading ? (
            <div className="space-y-2 animate-pulse">
              <div className="h-7 w-20 bg-border rounded" />
              <div className="h-3 w-16 bg-border rounded" />
            </div>
          ) : !freedomScore ? (
            <div className="flex flex-col items-center justify-center py-3">
              <p className="text-[11px] text-muted-foreground text-center">Not enough data available</p>
              <p className="text-[9px] text-muted-foreground mt-1">Create goals and maintain history to see your score</p>
            </div>
          ) : (
            <>
              <p className="text-xl font-bold text-success tracking-tight font-sans">
                {Math.round(freedomScore.current_score ?? 0)}%
              </p>
              <div className="flex items-center gap-2 mt-1.5">
                <span className={clsx(
                  "flex items-center gap-0.5 text-[10px] font-semibold",
                  freedomScore.trend === "up" ? "text-success" : freedomScore.trend === "down" ? "text-danger" : "text-muted-foreground"
                )}>
                  {freedomScore.trend === "up" ? <TrendingUp size={10} /> : freedomScore.trend === "down" ? <TrendingDown size={10} /> : <Minus size={10} />}
                  {freedomScore.change_percentage > 0 ? "+" : ""}{(freedomScore.change_percentage ?? 0).toFixed(1)}%
                </span>
                <span className="text-[10px] text-muted-foreground">from last month</span>
              </div>
              <div className="mt-2 pt-2 border-t border-border/50">
                <ExplainButton
                  title="Financial Freedom Score"
                  sections={[
                    { title: "What This Means", content: "Your Financial Freedom Score measures how close you are to achieving full financial independence. A score of 100% means your investments can sustain your lifestyle indefinitely.", icon: "lightbulb" },
                    { title: "Why It Matters", content: "This is the single most important metric for your financial health. Higher scores mean less reliance on active income and more security against life uncertainties.", icon: "trending" },
                    { title: "How It Is Calculated", content: "Based on your current savings rate, investment returns, monthly expenses, and total corpus relative to your target retirement corpus. Updated monthly from your goal health history.", icon: "chart" },
                    { title: "How to Improve", content: "Increase your monthly SIP, reduce discretionary expenses, diversify your portfolio, and extend your investment horizon. Each ₹1,000 additional SIP can improve this score by 1-2%.", icon: "check" },
                  ]}
                />
              </div>
            </>
          )}
        </motion.div>

        {/* Card 2: Goal Success Score */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 }}
          className="card-metric group relative overflow-hidden rounded-2xl border border-border glass p-4 hover:shadow-[0_0_30px_rgba(0,229,255,0.03)] transition-all duration-300"
        >
          <div className="absolute -bottom-10 -right-10 w-28 h-28 rounded-full opacity-[0.03] blur-3xl pointer-events-none bg-primary" />
          <div className="flex items-start justify-between mb-3">
            <h3 className="text-[10px] font-semibold text-muted uppercase tracking-wider">Goal Success Score</h3>
            <div className="w-8 h-8 rounded-lg flex items-center justify-center bg-white/[0.03] border border-border shrink-0">
              <Target size={14} className="text-primary" />
            </div>
          </div>
          {intelLoading ? (
            <div className="space-y-2 animate-pulse">
              <div className="h-7 w-20 bg-border rounded" />
              <div className="h-3 w-24 bg-border rounded" />
            </div>
          ) : !successScore ? (
            <div className="flex flex-col items-center justify-center py-3">
              <p className="text-[11px] text-muted-foreground text-center">Not enough data available</p>
              <p className="text-[9px] text-muted-foreground mt-1">Simulate goals to calculate success probability</p>
            </div>
          ) : (
            <>
              <p className={clsx("text-xl font-bold tracking-tight font-sans", getScoreColor(successScore.overall_percentage ?? 0))}>
                {Math.round(successScore.overall_percentage ?? 0)}%
              </p>
              <div className="flex items-center gap-2 mt-1.5">
                <span className={clsx("text-[10px] font-semibold", getScoreColor(successScore.confidence ?? 0))}>
                  {Math.round(successScore.confidence ?? 0)}% confidence
                </span>
                <span className="text-[10px] text-muted-foreground">over {successScore.total_goals ?? 0} goals</span>
              </div>
              <div className="mt-2 pt-2 border-t border-border/50">
                <ExplainButton
                  title="Goal Success Score"
                  sections={[
                    { title: "What This Means", content: "The weighted average probability that you will achieve ALL your financial goals. Based on Monte Carlo simulations that run thousands of market scenarios.", icon: "lightbulb" },
                    { title: "Why It Matters", content: "This is your overall financial health indicator. A score below 60% suggests your current savings strategy needs adjustment to meet your goals.", icon: "trending" },
                    { title: "How It Is Calculated", content: "Each goal runs 10,000 Monte Carlo simulations. The success rate across all simulations is averaged, weighted by goal priority and target amount.", icon: "chart" },
                    { title: "How to Improve", content: "Prioritize high-impact changes: increase SIP on goals with lowest probability, extend timelines for non-critical goals, or reallocate funds from optional goals.", icon: "check" },
                  ]}
                />
              </div>
            </>
          )}
        </motion.div>

        {/* Card 3: Monthly Gap Analysis */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="card-metric group relative overflow-hidden rounded-2xl border border-border glass p-4 hover:shadow-[0_0_30px_rgba(0,229,255,0.03)] transition-all duration-300"
        >
          <div className="absolute -bottom-10 -right-10 w-28 h-28 rounded-full opacity-[0.03] blur-3xl pointer-events-none bg-warning" />
          <div className="flex items-start justify-between mb-3">
            <h3 className="text-[10px] font-semibold text-muted uppercase tracking-wider">Monthly Gap Analysis</h3>
            <div className="w-8 h-8 rounded-lg flex items-center justify-center bg-white/[0.03] border border-border shrink-0">
              <Activity size={14} className="text-warning" />
            </div>
          </div>
          {intelLoading ? (
            <div className="space-y-2 animate-pulse">
              <div className="h-7 w-24 bg-border rounded" />
              <div className="h-3 w-20 bg-border rounded" />
            </div>
          ) : !monthlyGap ? (
            <div className="flex flex-col items-center justify-center py-3">
              <p className="text-[11px] text-muted-foreground text-center">Not enough data available</p>
              <p className="text-[9px] text-muted-foreground mt-1">Set up monthly SIP to see gap analysis</p>
            </div>
          ) : (
            <>
              <div className="flex items-baseline gap-2">
                <span className={clsx("text-xl font-bold tracking-tight font-sans", (monthlyGap.monthly_gap ?? 0) > 0 ? "text-danger" : "text-success")}>
                  {(monthlyGap.monthly_gap ?? 0) > 0 ? formatCurrency(monthlyGap.monthly_gap ?? 0) : "Surplus"}
                </span>
              </div>
              <div className="flex items-center justify-between mt-1.5 text-[10px]">
                <span className="text-muted-foreground">Available: <span className="text-foreground font-semibold">{formatCurrency(monthlyGap.available_sip ?? 0)}</span></span>
                <span className="text-muted-foreground">Required: <span className="text-foreground font-semibold">{formatCurrency(monthlyGap.required_sip ?? 0)}</span></span>
              </div>
              <div className="mt-2 pt-2 border-t border-border/50">
                <ExplainButton
                  title="Monthly Gap Analysis"
                  sections={[
                    { title: "What This Means", content: "The difference between what you currently invest monthly and what you need to invest to achieve all your goals on time.", icon: "lightbulb" },
                    { title: "Why It Matters", content: "A persistent monthly gap means you are systematically underfunding your goals. Even small gaps compound into large shortfalls over time.", icon: "trending" },
                    { title: "How It Is Calculated", content: "Available SIP = (Salary + Other Income - Expenses - Loan EMI). Required SIP = sum of all goal monthly contributions needed. Gap = Required - Available.", icon: "chart" },
                    { title: "How to Improve", content: "Reduce expenses, increase income, extend goal timelines, or deprioritize lower-priority goals. Every ₹1,000 gap closed improves success probability by 3-5%.", icon: "check" },
                  ]}
                />
              </div>
            </>
          )}
        </motion.div>

        {/* Card 4: AI Wealth Coach Summary */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
          className="card-metric group relative overflow-hidden rounded-2xl border border-border glass p-4 hover:shadow-[0_0_30px_rgba(0,229,255,0.03)] transition-all duration-300"
        >
          <div className="absolute -bottom-10 -right-10 w-28 h-28 rounded-full opacity-[0.03] blur-3xl pointer-events-none bg-cyan" />
          <div className="flex items-start justify-between mb-3">
            <h3 className="text-[10px] font-semibold text-muted uppercase tracking-wider">AI Wealth Coach</h3>
            <div className="w-8 h-8 rounded-lg flex items-center justify-center bg-white/[0.03] border border-border shrink-0">
              <Brain size={14} className="text-cyan" />
            </div>
          </div>
          {intelLoading ? (
            <div className="space-y-2 animate-pulse">
              <div className="h-3 w-full bg-border rounded" />
              <div className="h-3 w-3/4 bg-border rounded" />
              <div className="h-3 w-5/6 bg-border rounded" />
            </div>
          ) : !coachSummary ? (
            <div className="flex flex-col items-center justify-center py-3">
              <p className="text-[11px] text-muted-foreground text-center">Not enough data available</p>
              <p className="text-[9px] text-muted-foreground mt-1">AI coaching activates after goal analysis</p>
            </div>
          ) : (
            <div className="space-y-2">
              {(coachSummary.actions ?? []).length > 0 ? (
                coachSummary.actions.map((action, i) => {
                  const impactLabel = action.impact_score >= 15 ? "High" : action.impact_score >= 7 ? "Medium" : "Low";
                  const impactColor = action.impact_score >= 15 ? "text-success" : action.impact_score >= 7 ? "text-warning" : "text-muted-foreground";
                  const impactBg = action.impact_score >= 15 ? "bg-success/10 border-success/20" : action.impact_score >= 7 ? "bg-warning/10 border-warning/20" : "bg-white/[0.03] border-border";
                  const confidenceLabel = action.confidence_score >= 80 ? "High" : action.confidence_score >= 50 ? "Medium" : "Low";
                  const confidenceColor = action.confidence_score >= 80 ? "text-success" : action.confidence_score >= 50 ? "text-warning" : "text-danger";
                  const priorityColor = action.action_priority <= 2 ? "text-success" : action.action_priority <= 4 ? "text-warning" : "text-muted-foreground";
                  const benefitEstimate = Math.round((action.impact_score ?? 0) * (action.confidence_score ?? 50) / 100);
                  return (
                    <div key={action.id} className={clsx(
                      "p-3 rounded-xl border transition-all",
                      i === 0 ? "bg-primary/5 border-primary/20" : "bg-white/[0.02] border-border"
                    )}>
                      <div className="flex items-start gap-2">
                        <div className={clsx(
                          "w-7 h-7 rounded-lg flex items-center justify-center border shrink-0 mt-0.5",
                          i === 0 ? "bg-primary/10 border-primary/20" : "bg-white/[0.03] border-border"
                        )}>
                          <Zap size={12} className={i === 0 ? "text-primary" : "text-muted-foreground"} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-semibold text-foreground text-[11px]">
                            {(action.recommended_sip_increase ?? 0) > 0 && `Increase SIP by ${formatCurrency(action.recommended_sip_increase ?? 0)}`}
                            {(action.recommended_goal_delay ?? 0) > 0 && `Delay by ${action.recommended_goal_delay} year${action.recommended_goal_delay !== 1 ? "s" : ""}`}
                          </p>
                          <div className="flex items-center gap-1.5 mt-1.5 flex-wrap">
                            <span className={clsx("px-1.5 py-0.5 text-[9px] font-bold rounded border", impactBg, impactColor)}>
                              {impactLabel} Impact
                            </span>
                            <span className={clsx("px-1.5 py-0.5 text-[9px] font-bold rounded border", confidenceColor, "bg-white/[0.02] border-border")}>
                              {confidenceLabel} Confidence
                            </span>
                            <span className={clsx("px-1.5 py-0.5 text-[9px] font-bold rounded border", priorityColor, "bg-white/[0.02] border-border")}>
                              Priority #{action.action_priority}
                            </span>
                            <span className="px-1.5 py-0.5 text-[9px] font-bold rounded border bg-primary/5 border-primary/20 text-primary">
                              +{benefitEstimate}% Benefit
                            </span>
                          </div>
                          <p className="text-[10px] text-foreground font-semibold mt-1.5">
                            +{Math.round(action.impact_score ?? 0)}% probability &middot; {Math.round(action.confidence_score ?? 0)}% confidence
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                })
              ) : (
                <p className="text-[10px] text-muted-foreground">No coaching actions yet. Create goals to receive AI wealth coaching.</p>
              )}
              <div className="pt-1">
                <ExplainButton
                  title="AI Wealth Coach"
                  sections={[
                    { title: "What This Means", content: "Your AI Wealth Coach analyzes your entire financial profile and provides the 3 highest-impact actions you can take right now to improve your financial future.", icon: "lightbulb" },
                    { title: "Why It Matters", content: "Instead of generic advice, you get personalized, quantified recommendations. Each action shows exactly how much it improves your success probability.", icon: "trending" },
                    { title: "How It Is Calculated", content: "The AI simulates hundreds of combinations of SIP increases, timeline adjustments, and allocation changes to find the most impactful actions.", icon: "chart" },
                    { title: "How to Take Action", content: "Click into any goal detail page to see full coaching details. You can apply recommendations directly from there.", icon: "check" },
                  ]}
                />
              </div>
            </div>
          )}
        </motion.div>
      </div>

      {/* ===================================================== */}
      {/* SECTION: AI ALERT CENTER */}
      {/* ===================================================== */}
      {alerts && alerts.filter(a => !a.is_dismissed).length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-2xl border border-border glass p-5"
        >
          <h3 className="text-sm font-bold text-foreground flex items-center gap-2 mb-4">
            <AlertTriangle size={14} className="text-warning" />
            AI Alert Center
            <span className="text-[10px] font-mono text-muted-foreground">
              {alerts.filter(a => a.severity === "high" && !a.is_dismissed).length} critical
            </span>
          </h3>
          <AlertCenter alerts={alerts} />
        </motion.div>
      )}

      {/* Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <OverviewCard className="card-metric" title="Active Goals" value={String(overviewCards?.active_goals ?? goals.length)} icon={Target} color="var(--primary)" loading={!overviewCards} />
        <OverviewCard className="card-metric" title="Total Target Amount" value={overviewCards ? formatCurrency(overviewCards.total_future_wealth_target) : "—"} icon={BarChart3} color="var(--warning)" loading={!overviewCards} />
        <OverviewCard className="card-metric" title="Avg Achievement Probability" value={overviewCards ? `${Math.round(overviewCards.achievement_probability)}%` : "—"} icon={Gauge}
          color={overviewCards ? getProgressColor(overviewCards.achievement_probability) : "var(--primary)"} loading={!overviewCards}
          subtitle={overviewCards ? (<span className={getScoreColor(overviewCards.achievement_probability)}>{overviewCards.achievement_probability >= 80 ? "On Track" : overviewCards.achievement_probability >= 50 ? "Moderate" : "Needs Attention"}</span>) : undefined} />
        <OverviewCard className="card-metric" title="Financial Freedom Score" value={overviewCards ? `${overviewCards.financial_freedom_score}%` : "—"} icon={Zap}
          color={overviewCards ? getProgressColor(overviewCards.financial_freedom_score) : "var(--primary)"} loading={!overviewCards}
          subtitle={overviewCards ? (<span className={getScoreColor(overviewCards.financial_freedom_score)}>{overviewCards.financial_freedom_score >= 80 ? "Strong" : overviewCards.financial_freedom_score >= 50 ? "Building" : "Needs Work"}</span>) : undefined} />
        <OverviewCard className="card-metric" title="Combined Monthly SIP Required" value={overviewCards ? formatCurrency(overviewCards.required_monthly_sip) : "—"} icon={Wallet} color="var(--success)" loading={!overviewCards} />
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <ChartCard config={{ chartId: "goal-allocation", chartType: "allocation-chart", title: "Goal Allocation", currentValue: goals.reduce((s, g) => s + g.target_amount, 0), totalValue: goals.reduce((s, g) => s + g.target_amount, 0), labels: goals.map(g => g.goal_type || g.name), values: goals.map(g => g.target_amount), dataPoints: goals.length }}>
          <div className="rounded-2xl border border-border glass p-4">
            <h3 className="text-xs font-bold text-foreground flex items-center gap-2 mb-3">
              <BarChart3 size={14} className="text-primary" />
              Goal Allocation
            </h3>
            <GoalAllocationChart goals={goals} goalDashboards={goalDashboards} />
          </div>
        </ChartCard>
        <ChartCard config={{ chartId: "goal-milestones", chartType: "goal-projection", title: "Wealth Milestone Timeline", currentValue: goals.length, targetValue: goals.length, dataPoints: goals.length }}>
          <div className="rounded-2xl border border-border glass p-4">
            <h3 className="text-xs font-bold text-foreground flex items-center gap-2 mb-3">
              <Calendar size={14} className="text-primary" />
              Wealth Milestone Timeline
            </h3>
            <WealthMilestoneTimeline goals={goals} goalDashboards={goalDashboards} />
          </div>
        </ChartCard>
        <ChartCard config={{ chartId: "sip-distribution", chartType: "bar", title: "Monthly SIP Distribution", currentValue: goals.reduce((s, g) => s + g.monthly_contribution, 0), labels: goals.map(g => g.name), values: goals.map(g => g.monthly_contribution), dataPoints: goals.length }}>
          <div className="rounded-2xl border border-border glass p-4">
            <h3 className="text-xs font-bold text-foreground flex items-center gap-2 mb-3">
              <TrendingUp size={14} className="text-primary" />
              Monthly SIP Distribution
            </h3>
            <SIPDistribution goals={goals} />
          </div>
        </ChartCard>
        <ChartCard config={{ chartId: "goal-probability", chartType: "bar", title: "Achievement Probability", currentValue: goals.reduce((s, g) => s + (goalDashboards.get(g.id)?.achievement_probability ?? overview?.achievement_probability ?? 0), 0) / Math.max(goals.length, 1), dataPoints: goals.length, labels: goals.map(g => g.name), values: goals.map(g => goalDashboards.get(g.id)?.achievement_probability ?? overview?.achievement_probability ?? 0) }}>
          <div className="rounded-2xl border border-border glass p-4">
            <h3 className="text-xs font-bold text-foreground flex items-center gap-2 mb-3">
              <Gauge size={14} className="text-primary" />
              Achievement Probability
            </h3>
            <ProbChart data={goals.map(g => ({ name: g.name, prob: goalDashboards.get(g.id)?.achievement_probability ?? overview?.achievement_probability ?? 0 }))} />
          </div>
        </ChartCard>
      </div>

      {/* Goal Portfolio Cards — Priority Ranked */}
      <div className="space-y-4">
        <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
          <Target size={14} className="text-primary" />
          Goal Portfolio
          <span className="text-[10px] font-mono text-muted-foreground">{goals.length} active goals</span>
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {sortedGoals.map((goal, idx) => {
            const dash = goalDashboards.get(goal.id);
            const status = getGoalStatus(dash?.achievement_probability ?? 0, dash?.goal_gap_percentage);
            const shortfall = dash?.goal_shortfall ?? 0;
            const projected = dash?.projected_corpus ?? 0;
            const riskLabel = goal.risk_profile === "conservative" ? "Low Risk" : goal.risk_profile === "aggressive" ? "High Risk" : "Medium Risk";
            const riskColors: Record<string, string> = { conservative: "text-success bg-success/10 border-success/20", moderate: "text-warning bg-warning/10 border-warning/20", aggressive: "text-danger bg-danger/10 border-danger/20" };
            return (
              <motion.div key={goal.id} layout initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: idx * 0.05 }}
                className="rounded-2xl border border-border glass overflow-hidden group hover:border-primary/20 transition-all">
                <div onClick={() => router.push(`/goals/${goal.id}`)} className="p-4 cursor-pointer hover:bg-white/[0.02] transition-colors">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className={clsx("w-5 h-5 rounded-md flex items-center justify-center text-[9px] font-bold border shrink-0", idx === 0 ? "bg-primary/10 border-primary/20 text-primary" : "bg-card border-border text-muted-foreground")}>#{idx + 1}</span>
                        <h4 className="text-sm font-bold text-foreground truncate">{goal.name}</h4>
                        <span className={clsx("px-2 py-0.5 text-[9px] font-bold rounded-md border", status.color)}>{status.label}</span>
                      </div>
                      <p className="text-[10px] text-muted-foreground mt-1">{goal.goal_type === "retirement" ? "Retirement Corpus" : goal.category.replace("_", " ").replace(/\b\w/g, c => c.toUpperCase())} · {formatCurrency(goal.target_amount)}</p>
                    </div>
                    <ArrowRight size={14} className="text-muted-foreground shrink-0 opacity-0 group-hover:opacity-100 transition-opacity" />
                  </div>
                  <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-[10px]">
                    <div><span className="text-muted-foreground">Current Savings</span><p className="text-foreground font-semibold font-mono mt-0.5">{formatCurrency(goal.current_amount)}</p></div>
                    <div><span className="text-muted-foreground">Target Amount</span><p className="text-foreground font-semibold font-mono mt-0.5">{formatCurrency(goal.target_amount)}</p></div>
                    <div><span className="text-muted-foreground">Monthly SIP</span><p className="text-foreground font-semibold font-mono mt-0.5">{formatCurrency(goal.monthly_contribution)}/mo</p></div>
                    <div><span className="text-muted-foreground">Target Date</span><p className="text-foreground font-semibold font-mono mt-0.5">{new Date(goal.target_date).toLocaleDateString("en-IN", { month: "short", year: "numeric" })}</p></div>
                    <div><span className="text-muted-foreground">Risk Profile</span><p className={clsx("font-semibold font-mono mt-0.5", riskColors[goal.risk_profile]?.split(" ")[0] || "text-foreground")}>{riskLabel}</p></div>
                    <div><span className="text-muted-foreground">Required SIP</span><p className={clsx("font-semibold font-mono mt-0.5", dash?.goal_gap_percentage && dash.goal_gap_percentage > 30 ? "text-warning" : "text-foreground")}>{dash ? formatCurrency(dash?.projected_corpus > 0 ? Math.round(dash?.goal?.monthly_contribution * (1 + (dash?.goal_gap_percentage || 0) / 100)) : goal.monthly_contribution) : "—"}</p></div>
                  </div>
                  <div className="mt-3 pt-3 border-t border-border/50 grid grid-cols-3 gap-2">
                    <div className="text-center"><p className={clsx("text-xs font-bold font-mono", getScoreColor(dash?.achievement_probability ?? 0))}>{dash ? `${Math.round(dash.achievement_probability)}%` : "—"}</p><p className="text-[9px] text-muted-foreground">Success Prob.</p></div>
                    <div className="text-center"><p className="text-xs font-bold text-foreground font-mono">{dash ? formatCurrency(projected) : "—"}</p><p className="text-[9px] text-muted-foreground">Projected Corpus</p></div>
                    <div className="text-center"><p className={clsx("text-xs font-bold font-mono", shortfall > 0 ? "text-warning" : "text-success")}>{dash ? (shortfall > 0 ? formatCurrency(shortfall) : "Surplus") : "—"}</p><p className="text-[9px] text-muted-foreground">{shortfall > 0 ? "Shortfall" : "Surplus"}</p></div>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>

      {/* Multi-Goal Optimizer */}
      {goals.length > 1 && (
        <div className="rounded-2xl border border-border glass p-5">
          <h3 className="text-sm font-bold text-foreground flex items-center gap-2 mb-4">
            <BarChart3 size={14} className="text-primary" />
            Multi-Goal Optimizer
            <span className="text-[10px] font-mono text-muted-foreground">Priority analysis across all goals</span>
          </h3>
          {loadingMulti ? (
            <div className="h-[120px] rounded-xl bg-border/20 animate-pulse" />
          ) : multiOptimizer ? (
            <div className="space-y-4">
              {(() => {
                const availableSip = profile ? (profile.monthly_salary + profile.other_income - profile.monthly_expenses - profile.loan_amount) : 0;
                const requiredSip = multiOptimizer.total_required_sip;
                const gap = Math.max(0, requiredSip - availableSip);
                const successScore = goals.reduce((sum, g) => { const d = goalDashboards.get(g.id); return sum + (d?.achievement_probability ?? 0); }, 0) / Math.max(goals.length, 1);
                return (
                  <>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      <div className="p-3 rounded-xl bg-success/5 border border-success/20 text-center">
                        <p className="text-lg font-bold text-success font-mono">{formatCurrency(Math.max(0, availableSip))}</p>
                        <p className="text-[9px] text-muted-foreground">Available SIP</p>
                        <p className="text-[8px] text-muted-foreground mt-0.5">Salary + Other - Expenses - EMI</p>
                      </div>
                      <div className="p-3 rounded-xl bg-warning/5 border border-warning/20 text-center">
                        <p className="text-lg font-bold text-warning font-mono">{formatCurrency(requiredSip)}</p>
                        <p className="text-[9px] text-muted-foreground">Required SIP</p>
                        <p className="text-[8px] text-muted-foreground mt-0.5">Sum of all goal SIPs</p>
                      </div>
                      <div className={clsx("p-3 rounded-xl border text-center", gap > 0 ? "bg-danger/5 border-danger/20" : "bg-success/5 border-success/20")}>
                        <p className={clsx("text-lg font-bold font-mono", gap > 0 ? "text-danger" : "text-success")}>{gap > 0 ? formatCurrency(gap) : "₹0"}</p>
                        <p className="text-[9px] text-muted-foreground">Monthly Gap</p>
                        <p className="text-[8px] text-muted-foreground mt-0.5">{gap > 0 ? "Required - Available" : "On track ✓"}</p>
                      </div>
                      <div className="p-3 rounded-xl bg-primary/5 border border-primary/20 text-center">
                        <p className={clsx("text-lg font-bold font-mono", getScoreColor(successScore))}>{Math.round(successScore)}%</p>
                        <p className="text-[9px] text-muted-foreground">Success Score</p>
                        <p className="text-[8px] text-muted-foreground mt-0.5">Weighted avg probability</p>
                      </div>
                    </div>
                    {gap > 0 && (
                      <div className="p-3 rounded-xl bg-warning/5 border border-warning/20 flex items-start gap-2">
                        <AlertTriangle size={14} className="text-warning shrink-0 mt-0.5" />
                        <div>
                          <p className="text-[11px] font-semibold text-foreground">Monthly Investment Gap Detected</p>
                          <p className="text-[10px] text-muted-foreground mt-0.5">You need additional {formatCurrency(gap)}/month. Consider increasing income, reducing expenses, or reprioritizing lower-priority goals.</p>
                        </div>
                      </div>
                    )}
                  </>
                );
              })()}

              {multiOptimizer.priority_order && multiOptimizer.priority_order.length > 0 && (
                <div>
                  <p className="text-[10px] font-semibold text-muted uppercase mb-2">Priority Order</p>
                  <div className="flex flex-wrap gap-2">
                    {multiOptimizer.priority_order.map((name: string, i: number) => (
                      <span key={name} className={clsx("px-3 py-1 rounded-lg text-[10px] font-bold border", i === 0 ? "bg-primary/10 border-primary/20 text-primary" : "bg-card border-border text-muted-foreground")}>{i + 1}. {name}</span>
                    ))}
                  </div>
                </div>
              )}

              {multiOptimizer.goals && (
                <div className="overflow-x-auto">
                  <table className="w-full text-[10px]">
                    <thead>
                      <tr className="border-b border-border">
                        <th className="text-left py-2 pr-3 text-muted-foreground font-semibold">Goal</th>
                        <th className="text-right py-2 px-3 text-muted-foreground font-semibold">Score</th>
                        <th className="text-right py-2 px-3 text-muted-foreground font-semibold">Priority</th>
                        <th className="text-right py-2 px-3 text-muted-foreground font-semibold">Urgency</th>
                        <th className="text-right py-2 px-3 text-muted-foreground font-semibold">Gap</th>
                        <th className="text-right py-2 px-3 text-muted-foreground font-semibold">Prob.</th>
                        <th className="text-right py-2 pl-3 text-muted-foreground font-semibold">SIP</th>
                      </tr>
                    </thead>
                    <tbody>
                      {multiOptimizer.goals.map((g: any) => (
                        <tr key={g.goal_id} className="border-b border-border/50 hover:bg-white/[0.01]">
                          <td className="py-2 pr-3 text-foreground font-semibold truncate max-w-[120px]">{g.name}</td>
                          <td className="text-right py-2 px-3 font-mono">{Math.round(g.overall_score)}</td>
                          <td className="text-right py-2 px-3 font-mono">{Math.round(g.priority_score)}</td>
                          <td className="text-right py-2 px-3 font-mono">{Math.round(g.urgency_score)}</td>
                          <td className={clsx("text-right py-2 px-3 font-mono", g.gap_score > 50 ? "text-danger" : g.gap_score > 20 ? "text-warning" : "text-success")}>{Math.round(g.gap_score)}%</td>
                          <td className={clsx("text-right py-2 px-3 font-mono", g.achievement_probability >= 80 ? "text-success" : g.achievement_probability >= 50 ? "text-warning" : "text-danger")}>{Math.round(g.achievement_probability)}%</td>
                          <td className="text-right py-2 pl-3 font-mono">{formatCurrency(g.monthly_sip)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {multiOptimizer.recommendations && multiOptimizer.recommendations.length > 0 && (
                <div className="space-y-2 pt-2 border-t border-border/50">
                  <p className="text-[10px] font-semibold text-muted uppercase">Recommendations</p>
                  {multiOptimizer.recommendations.map((rec: any, i: number) => (
                    <div key={i} className="flex items-start gap-2 p-2 rounded-lg bg-primary/5 border border-primary/10">
                      <Lightbulb size={12} className="text-primary shrink-0 mt-0.5" />
                      <div><p className="text-[10px] font-semibold text-foreground">{rec.title}</p><p className="text-[9px] text-muted-foreground">{rec.description}</p></div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <p className="text-xs text-muted-foreground text-center py-6">Run multi-goal optimization to see priority analysis.</p>
          )}
        </div>
      )}

      {/* What-If Analysis */}
      {selectedGoal && (
        <div className="rounded-2xl border border-border glass overflow-hidden">
          <details className="group">
            <summary className="p-5 cursor-pointer flex items-center justify-between hover:bg-white/[0.01] transition-colors">
              <div className="flex items-center gap-2">
                <Sliders size={14} className="text-primary" />
                <h3 className="text-sm font-bold text-foreground">What-If Analysis</h3>
                <span className="text-[10px] text-muted-foreground">for {selectedGoal.name}</span>
              </div>
              <ChevronDown size={16} className="text-muted-foreground group-open:rotate-180 transition-transform" />
            </summary>
            <div className="px-5 pb-5 space-y-4 border-t border-border/50 pt-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="text-[10px] font-semibold text-muted mb-1 block">Monthly SIP (₹)</label>
                  <input type="number" min={0} value={whatIfParams.monthly_sip || selectedGoal.monthly_contribution}
                    onChange={e => { setWhatIfParams(p => ({ ...p, monthly_sip: parseInt(e.target.value) || 0 })); setWhatIfGoalId(selectedGoal.id); }}
                    className="w-full h-10 px-3 rounded-xl bg-card border border-border text-xs text-foreground focus:border-primary/40 focus:outline-none" />
                </div>
                <div>
                  <label className="text-[10px] font-semibold text-muted mb-1 block">Target Amount (₹)</label>
                  <input type="number" min={0} value={whatIfParams.target_amount || selectedGoal.target_amount}
                    onChange={e => { setWhatIfParams(p => ({ ...p, target_amount: parseInt(e.target.value) || 0 })); setWhatIfGoalId(selectedGoal.id); }}
                    className="w-full h-10 px-3 rounded-xl bg-card border border-border text-xs text-foreground focus:border-primary/40 focus:outline-none" />
                </div>
                <div>
                  <label className="text-[10px] font-semibold text-muted mb-1 block">Target Date</label>
                  <input type="date" value={whatIfParams.target_date || selectedGoal.target_date}
                    onChange={e => { setWhatIfParams(p => ({ ...p, target_date: e.target.value })); setWhatIfGoalId(selectedGoal.id); }}
                    className="w-full h-10 px-3 rounded-xl bg-card border border-border text-xs text-foreground focus:border-primary/40 focus:outline-none" />
                </div>
              </div>
              <div className="flex justify-end">
                <button onClick={() => handleWhatIf(selectedGoal.id)} disabled={whatIfLoading}
                  className="h-10 px-5 rounded-xl bg-gradient-to-r from-primary to-success text-primary-foreground text-xs font-semibold hover:shadow-[0_0_20px_rgba(0,255,136,0.3)] transition-all flex items-center gap-2 disabled:opacity-50">
                  {whatIfLoading ? <Loader2 size={14} className="animate-spin" /> : <RefreshCw size={14} />}
                  {whatIfLoading ? "Calculating..." : "Recalculate"}
                </button>
              </div>
              {whatIfResult && (
                <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="grid grid-cols-3 gap-4 pt-2">
                  <div className="p-3 rounded-xl bg-success/5 border border-success/20 text-center">
                    <p className="text-2xl font-bold text-success font-mono">{formatCurrency(whatIfResult.projected_corpus)}</p>
                    <p className="text-[10px] text-muted-foreground mt-0.5">Projected Corpus</p>
                  </div>
                  <div className="p-3 rounded-xl bg-primary/5 border border-primary/20 text-center">
                    <p className="text-2xl font-bold text-primary font-mono">{whatIfResult.success_probability}%</p>
                    <p className="text-[10px] text-muted-foreground mt-0.5">Success Probability</p>
                  </div>
                  <div className="p-3 rounded-xl bg-warning/5 border border-warning/20 text-center">
                    <p className="text-2xl font-bold text-warning font-mono">{whatIfResult.completion_year}</p>
                    <p className="text-[10px] text-muted-foreground mt-0.5">Completion Year</p>
                  </div>
                </motion.div>
              )}
            </div>
          </details>
        </div>
      )}

      {/* Acceleration Scenarios */}
      {selectedGoal && (
        <div className="rounded-2xl border border-border glass overflow-hidden">
          <details className="group">
            <summary className="p-5 cursor-pointer flex items-center justify-between hover:bg-white/[0.01] transition-colors">
              <div className="flex items-center gap-2">
                <Zap size={14} className="text-primary" />
                <h3 className="text-sm font-bold text-foreground">Acceleration Scenarios</h3>
                <span className="text-[10px] text-muted-foreground">for {selectedGoal.name}</span>
              </div>
              <ChevronDown size={16} className="text-muted-foreground group-open:rotate-180 transition-transform" />
            </summary>
            <div className="px-5 pb-5 space-y-4 border-t border-border/50 pt-4">
              <div className="flex items-center gap-4">
                <div className="flex-1 max-w-xs">
                  <label className="text-[10px] font-semibold text-muted mb-1 block">Extra Monthly SIP (₹)</label>
                  <input type="number" min={0} step={1000} value={accelExtraSip}
                    onChange={e => setAccelExtraSip(parseInt(e.target.value) || 0)}
                    className="w-full h-10 px-3 rounded-xl bg-card border border-border text-xs text-foreground focus:border-primary/40 focus:outline-none" />
                </div>
                <button onClick={() => handleAcceleration(selectedGoal.id)} disabled={accelLoading}
                  className="h-10 px-5 rounded-xl bg-gradient-to-r from-primary to-success text-primary-foreground text-xs font-semibold hover:shadow-[0_0_20px_rgba(0,255,136,0.3)] transition-all flex items-center gap-2 self-end disabled:opacity-50">
                  {accelLoading ? <Loader2 size={14} className="animate-spin" /> : <Zap size={14} />}
                  {accelLoading ? "Analyzing..." : "Analyze"}
                </button>
              </div>
              {accelResult && accelResult.scenarios && (
                <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-3">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {accelResult.scenarios.map((scenario, i) => (
                      <div key={i} className={clsx("p-3 rounded-xl border text-center", i === 0 ? "bg-primary/5 border-primary/20" : "bg-white/[0.02] border-border")}>
                        <p className="text-[10px] font-semibold text-muted uppercase mb-1">{i === 0 ? "Current Plan" : `+₹${formatIndian(scenario.extra_sip)}/mo`}</p>
                        {i > 0 && <p className="text-xs font-bold text-success mb-1">Extra: {formatCurrency(scenario.extra_sip)}</p>}
                        <p className="text-sm font-bold text-foreground font-mono">{formatCurrency(scenario.total_sip)}</p>
                        <p className="text-[9px] text-muted-foreground">Total SIP</p>
                        <p className="text-xs font-bold text-foreground font-mono mt-1">{formatCurrency(scenario.projected_corpus)}</p>
                        <p className="text-[9px] text-muted-foreground">Projected</p>
                        <div className="flex items-center justify-center gap-1 mt-1">
                          <span className={clsx("text-xs font-bold font-mono", scenario.achievement_probability >= 80 ? "text-success" : scenario.achievement_probability >= 50 ? "text-warning" : "text-danger")}>{scenario.achievement_probability}%</span>
                          <span className="text-[9px] text-muted-foreground">prob.</span>
                        </div>
                        <p className="text-[9px] text-success font-semibold mt-1">Saves {scenario.years_saved} yr{scenario.years_saved !== 1 ? "s" : ""}</p>
                      </div>
                    ))}
                  </div>
                </motion.div>
              )}
            </div>
          </details>
        </div>
      )}

      {/* AI Insights */}
      {insights.length > 0 && (
        <div className="rounded-2xl border border-border glass p-5">
          <h3 className="text-sm font-bold text-foreground flex items-center gap-2 mb-4">
            <Lightbulb size={14} className="text-primary" />
            AI Insights <span className="text-[10px] font-mono text-muted-foreground">{insights.length} insights across all goals</span>
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {insights.slice(0, 10).map((insight, i) => {
              const { icon: Icon, color } = getInsightIcon(insight.category || "analysis");
              return (
                <motion.div key={insight.id || i} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }}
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
        </div>
      )}

      {/* Goal Health Scores */}
      {healthScores.size > 0 && (
        <div className="rounded-2xl border border-border glass p-5">
          <h3 className="text-sm font-bold text-foreground flex items-center gap-2 mb-4">
            <Gauge size={14} className="text-primary" />
            Goal Health Scores <span className="text-[10px] font-mono text-muted-foreground">Portfolio-wide health assessment</span>
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {sortedGoals.map((goal) => {
              const hs = healthScores.get(goal.id);
              if (!hs) return null;
              return (
                <motion.div key={goal.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
                  className="rounded-xl border border-border bg-white/[0.02] p-4 hover:bg-white/[0.04] transition-colors">
                  <div className="flex items-center justify-between mb-3">
                    <p className="text-xs font-semibold text-foreground">{goal.name}</p>
                    <span className={clsx("text-sm font-bold font-mono", getScoreColor(hs.overall))}>{hs.overall}%</span>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <div className="text-center"><span className={clsx("text-xs font-bold font-mono", getScoreColor(hs.savings_rate))}>{hs.savings_rate}%</span><p className="text-[8px] text-muted-foreground">Savings</p></div>
                    <div className="text-center"><span className={clsx("text-xs font-bold font-mono", getScoreColor(hs.risk_alignment))}>{hs.risk_alignment}%</span><p className="text-[8px] text-muted-foreground">Risk</p></div>
                    <div className="text-center"><span className={clsx("text-xs font-bold font-mono", getScoreColor(hs.inflation_readiness))}>{hs.inflation_readiness}%</span><p className="text-[8px] text-muted-foreground">Inflation</p></div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>
      )}

      {/* Risk Assessment */}
      {[...riskAnalyses.values()].some(r => r.length > 0) && (
        <div className="rounded-2xl border border-border glass p-5">
          <h3 className="text-sm font-bold text-foreground flex items-center gap-2 mb-4">
            <AlertTriangle size={14} className="text-warning" />
            Risk Assessment <span className="text-[10px] font-mono text-muted-foreground">Across all goals</span>
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {sortedGoals.map((goal) => {
              const risks = riskAnalyses.get(goal.id);
              if (!risks || risks.length === 0) return null;
              return (
                <div key={goal.id} className="space-y-2">
                  <p className="text-[10px] font-semibold text-muted uppercase tracking-wider">{goal.name}</p>
                  {risks.map((risk, i) => {
                    const sc = getSeverityConfig(risk.severity);
                    const Icon = sc.icon;
                    return (
                      <div key={risk.id || i} className={clsx("p-3 rounded-xl border flex items-start gap-2", sc.bg, sc.border)}>
                        <Icon size={12} className={clsx(sc.color, "shrink-0 mt-0.5")} />
                        <div>
                          <div className="flex items-center gap-2"><span className={clsx("text-[8px] font-bold uppercase", sc.color)}>{risk.severity}</span><p className="text-[10px] font-semibold text-foreground">{risk.title}</p></div>
                          <p className="text-[9px] text-muted-foreground mt-0.5">{risk.description}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Wealth Roadmap */}
      {[...roadmaps.values()].some(r => r.length > 0) && (
        <div className="rounded-2xl border border-border glass p-5">
          <h3 className="text-sm font-bold text-foreground flex items-center gap-2 mb-4">
            <Flag size={14} className="text-primary" />
            Wealth Roadmap <span className="text-[10px] font-mono text-muted-foreground">Key milestones ahead</span>
          </h3>
          <div className="relative pl-8">
            <div className="absolute left-[11px] top-2 bottom-2 w-0.5 bg-border" />
            <div className="space-y-4">
              {sortedGoals.map((goal) => {
                const road = roadmaps.get(goal.id);
                if (!road || road.length === 0) return null;
                const sortedRoad = [...road].sort((a, b) => a.year - b.year);
                return (
                  <div key={goal.id} className="space-y-2">
                    <p className="text-[10px] font-semibold text-muted uppercase tracking-wider pl-4">{goal.name}</p>
                    {sortedRoad.slice(0, 3).map((milestone, i) => (
                      <div key={milestone.id || i} className="relative flex items-start gap-4 ml-4">
                        <div className={clsx("absolute -left-8 w-5 h-5 rounded-full border-2 flex items-center justify-center bg-card", i === sortedRoad.length - 1 ? "border-success" : "border-primary")}>
                          <div className={clsx("w-1.5 h-1.5 rounded-full", i === sortedRoad.length - 1 ? "bg-success" : "bg-primary")} />
                        </div>
                        <div className="flex-1 min-w-0 bg-white/[0.01] rounded-lg border border-border/50 p-2.5">
                          <div className="flex items-center gap-2">
                            <p className="text-[11px] font-semibold text-foreground">{milestone.title}</p>
                            <span className="text-[9px] font-mono text-primary font-semibold">Year {milestone.year}</span>
                          </div>
                          <p className="text-[9px] text-muted-foreground mt-0.5">{milestone.description}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* New Goal Modal */}
      {showNewGoalForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm" onClick={() => setShowNewGoalForm(false)}>
          <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
            className="bg-card border border-border rounded-2xl p-6 w-full max-w-xl mx-4 max-h-[90vh] overflow-y-auto"
            onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-bold text-foreground">Create New Goal</h3>
              <button onClick={() => setShowNewGoalForm(false)} className="w-8 h-8 rounded-xl bg-white/5 flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors"><X size={16} /></button>
            </div>
            {goalErrors.length > 0 && (
              <div className="rounded-xl bg-danger/5 border border-danger/10 p-3 mb-4">
                {goalErrors.map((e, i) => (<p key={i} className="text-xs text-danger flex items-center gap-1.5"><AlertCircle size={12} />{e}</p>))}
              </div>
            )}
            <div className="space-y-4">
              <div>
                <label className="text-[11px] font-semibold text-muted uppercase tracking-wider mb-1.5 block">Goal Name</label>
                <input value={goalForm.name} onChange={e => setGoalForm(f => ({ ...f, name: e.target.value }))} placeholder="e.g., Retirement Corpus"
                  className="w-full h-11 px-4 rounded-xl bg-card border border-border text-sm text-foreground focus:border-primary/40 focus:outline-none transition-colors" />
                <div className="flex flex-wrap gap-2 mt-2">
                  {GOAL_TEMPLATES.map(t => {
                    const Icon = t.icon;
                    return (
                      <button key={t.name} onClick={() => setGoalForm(f => ({ ...f, name: t.name }))}
                        className="h-8 px-3 rounded-lg bg-white/5 border border-border text-xs text-muted-foreground hover:text-foreground hover:border-primary/30 transition-all flex items-center gap-1.5">
                        <Icon size={12} /> {t.name}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[11px] font-semibold text-muted uppercase tracking-wider mb-1.5 block">Target Amount (₹)</label>
                  <input type="number" min={0} value={goalForm.target_amount || ""}
                    onChange={e => setGoalForm(f => ({ ...f, target_amount: parseInt(e.target.value) || 0 }))}
                    className="w-full h-11 px-4 rounded-xl bg-card border border-border text-sm text-foreground focus:border-primary/40 focus:outline-none transition-colors" />
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-muted uppercase tracking-wider mb-1.5 block">Target Date</label>
                  <input type="date" value={goalForm.target_date}
                    onChange={e => setGoalForm(f => ({ ...f, target_date: e.target.value }))}
                    className="w-full h-11 px-4 rounded-xl bg-card border border-border text-sm text-foreground focus:border-primary/40 focus:outline-none transition-colors" />
                </div>
              </div>
              <div>
                <label className="text-[11px] font-semibold text-muted uppercase tracking-wider mb-1.5 block">Monthly Contribution (₹)</label>
                <input type="number" min={0} value={goalForm.monthly_contribution || ""}
                  onChange={e => setGoalForm(f => ({ ...f, monthly_contribution: parseInt(e.target.value) || 0 }))}
                  className="w-full h-11 px-4 rounded-xl bg-card border border-border text-sm text-foreground focus:border-primary/40 focus:outline-none transition-colors" />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-muted uppercase tracking-wider mb-1.5 block">Category</label>
                <select value={goalForm.category} onChange={e => setGoalForm(f => ({ ...f, category: e.target.value }))}
                  className="w-full h-11 px-4 rounded-xl bg-card border border-border text-sm text-foreground focus:border-primary/40 focus:outline-none transition-colors">
                  <option value="short_term">Short Term</option>
                  <option value="mid_term">Mid Term</option>
                  <option value="long_term">Long Term</option>
                </select>
              </div>
            </div>
            <div className="flex gap-3 mt-6">
              <button onClick={() => setShowNewGoalForm(false)}
                className="flex-1 h-11 rounded-xl bg-card border border-border text-foreground text-sm font-semibold hover:bg-elevated transition-all">Cancel</button>
              <button onClick={async () => {
                const errs: string[] = [];
                if (!goalForm.name.trim()) errs.push("Goal name is required");
                if (goalForm.target_amount <= 0) errs.push("Target amount must be greater than 0");
                if (!goalForm.target_date) errs.push("Target date is required");
                if (goalForm.monthly_contribution <= 0) errs.push("Monthly contribution is required");
                setGoalErrors(errs);
                if (errs.length > 0) return;
                setCreatingGoal(true);
                try {
                  const result = await createGoal({ ...goalForm, risk_profile: selectedRisk });
                  setShowNewGoalForm(false);
                  setSelectedGoalId(result?.goal?.id || null);
                  await refresh();
                  intelRefresh();
                  await new Promise(r => setTimeout(r, 500));
                  if (result?.goal?.id) {
                    apiGetGoalDashboard(result.goal.id, userId).then(dash => { if (dash) setGoalDashboards(prev => new Map(prev).set(result.goal.id, dash)); }).catch(() => {});
                    apiGetGoalProjections(result.goal.id).then(proj => { if (proj) setGoalProjections(prev => new Map(prev).set(result.goal.id, proj)); }).catch(() => {});
                  }
                } catch (e: any) { setGoalErrors([e?.message || "Failed to create goal"]); }
                setCreatingGoal(false);
              }} disabled={creatingGoal}
                className="flex-1 h-11 rounded-xl bg-gradient-to-r from-primary to-success text-primary-foreground text-sm font-semibold hover:shadow-[0_0_20px rgba(0,255,136,0.3)] transition-all flex items-center justify-center gap-2 disabled:opacity-50">
                {creatingGoal ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} />}
                {creatingGoal ? "Creating..." : "Create Goal"}
              </button>
            </div>
          </motion.div>
        </div>
      )}

      {pageError && (
        <div className="rounded-xl bg-danger/5 border border-danger/10 p-3 flex items-center justify-between">
          <p className="text-xs text-danger flex items-center gap-1.5"><AlertCircle size={12} />{pageError}</p>
          <button onClick={handleRetry} className="text-xs text-danger font-semibold hover:underline">Retry</button>
        </div>
      )}
    </PageContainer>
  );
}

function OverviewCard({ title, value, icon: Icon, color, loading, subtitle, className }: {
  title: string; value: string; icon: any; color: string; loading?: boolean; subtitle?: React.ReactNode; className?: string;
}) {
  if (loading) {
    return (<div className="rounded-2xl border border-border glass p-4 animate-pulse"><div className="h-3 w-16 bg-border rounded mb-3" /><div className="h-7 w-24 bg-border rounded" /></div>);
  }
  return (
    <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} whileHover={{ y: -2, transition: { duration: 0.2 } }}
      className={clsx("group relative overflow-hidden rounded-2xl border border-border glass p-4 hover:shadow-[0_0_30px_rgba(0,229,255,0.03)] transition-all duration-300", className)}>
      <div className="absolute -bottom-10 -right-10 w-28 h-28 rounded-full opacity-[0.03] blur-3xl pointer-events-none" style={{ backgroundColor: color }} />
      <div className="flex items-start justify-between mb-2">
        <h3 className="text-[10px] font-semibold text-muted uppercase tracking-wider">{title}</h3>
        <div className="w-8 h-8 rounded-lg flex items-center justify-center bg-white/[0.03] border border-border shrink-0"><Icon size={14} style={{ color }} /></div>
      </div>
      <p className="text-xl font-bold text-foreground tracking-tight font-sans">{value}</p>
      {subtitle && <p className="text-[10px] font-medium mt-1">{subtitle}</p>}
    </motion.div>
  );
}
