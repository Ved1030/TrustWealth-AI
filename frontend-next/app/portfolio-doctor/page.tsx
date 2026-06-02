"use client";

import { useEffect, useRef } from "react";
import { motion } from "framer-motion";
import { clsx } from "clsx";
import {
  Stethoscope, Shield, AlertTriangle, TrendingUp,
  Target, Zap,
  BarChart3, RefreshCw,
  Loader2, ChevronDown,
  AlertCircle,
  Lightbulb, AlertOctagon,
  Send, MessageSquare, Sparkles,
  ArrowUp, ArrowDown,
  Wallet, PiggyBank, Activity, Award,
  Clock, Database, Brain,
  DollarSign, TrendingDown,
  Briefcase,
  Coins,
  Gauge,
} from "lucide-react";
import { PageContainer, SectionHeader } from "@/components/layout/PageContainer";
import { usePortfolioDoctor } from "@/hooks/usePortfolioDoctor";
import type {
  DoctorSnapshot, DoctorActionCenter,
  DoctorChatResponse, DoctorChatMessage,
} from "@/types/doctor";

// =====================================================
// HELPERS
// =====================================================

function formatIndian(n: number): string {
  if (n == null || isNaN(n)) return "0";
  return Math.round(n).toLocaleString("en-IN", { maximumFractionDigits: 0 });
}

function formatCurrency(n: number): string {
  if (n == null || isNaN(n)) return "₹0";
  if (Math.abs(n) >= 10000000) return `₹${(n / 10000000).toFixed(1)}Cr`;
  if (Math.abs(n) >= 100000) return `₹${(n / 100000).toFixed(1)}L`;
  if (Math.abs(n) >= 1000) return `₹${(n / 1000).toFixed(1)}K`;
  return `₹${n.toFixed(0)}`;
}

function formatCurrencyLong(n: number): string {
  if (n == null || isNaN(n)) return "₹0";
  return "₹" + formatIndian(n);
}

function getScoreColor(score: number): string {
  if (score == null || isNaN(score)) return "text-muted-foreground";
  if (score >= 80) return "text-success";
  if (score >= 50) return "text-warning";
  return "text-danger";
}

function getScoreBg(score: number): string {
  if (score == null || isNaN(score)) return "bg-white/[0.02] border-border";
  if (score >= 80) return "bg-success/5 border-success/20";
  if (score >= 50) return "bg-warning/5 border-warning/20";
  return "bg-danger/5 border-danger/20";
}

function getProgressColor(score: number): string {
  if (score >= 80) return "var(--success)";
  if (score >= 50) return "var(--warning)";
  return "var(--danger)";
}

function getGradeColor(grade: string): string {
  if (grade === "A+" || grade === "A") return "text-success";
  if (grade === "B+" || grade === "B") return "text-warning";
  return "text-danger";
}

function getGradeBg(grade: string): string {
  if (grade === "A+" || grade === "A") return "bg-success/10 border-success/20";
  if (grade === "B+" || grade === "B") return "bg-warning/10 border-warning/20";
  return "bg-danger/10 border-danger/20";
}

// =====================================================
// COMPONENTS
// =====================================================

function ScoreGauge({ value, size = 100, label, color, sublabel }: {
  value: number; size?: number; label?: string; color?: string; sublabel?: string;
}) {
  const radius = (size - 16) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.min(100, Math.max(0, value ?? 0));
  const gaugeColor = color || getProgressColor(clamped);
  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="var(--border)" strokeWidth="6" />
        <motion.circle
          cx={size / 2} cy={size / 2} r={radius}
          fill="none" stroke={gaugeColor} strokeWidth="6" strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: circumference - (clamped / 100) * circumference }}
          transition={{ duration: 1.2, ease: "easeOut" }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-lg font-bold text-foreground font-mono">{Math.round(clamped)}</span>
        {label && <span className="text-[8px] text-muted-foreground mt-0.5">{label}</span>}
      </div>
      {sublabel && <span className="absolute -bottom-4 text-[8px] text-muted-foreground">{sublabel}</span>}
    </div>
  );
}

function MetricCard({ title, value, icon: Icon, color, subtitle, format }: {
  title: string; value: number | string; icon: any; color?: string; subtitle?: string; format?: "currency" | "percent" | "number";
}) {
  const displayValue = typeof value === "number" && format === "currency"
    ? formatCurrency(value)
    : typeof value === "number" && format === "percent"
    ? `${value}%`
    : typeof value === "number"
    ? formatIndian(value)
    : value;
  const valColor = color || (typeof value === "number" ? getScoreColor(value) : "text-foreground");

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-xl border border-border bg-white/[0.02] p-4 hover:bg-white/[0.04] transition-all"
    >
      <div className="flex items-center gap-2.5 mb-2">
        <div className="w-8 h-8 rounded-lg bg-primary/5 border border-primary/10 flex items-center justify-center">
          <Icon size={14} className="text-primary" />
        </div>
        <span className="text-[10px] font-semibold text-muted uppercase tracking-wider">{title}</span>
      </div>
      <p className={clsx("text-lg font-bold font-mono", valColor)}>{displayValue}</p>
      {subtitle && <p className="text-[9px] text-muted-foreground mt-0.5">{subtitle}</p>}
    </motion.div>
  );
}

function SnapshotCard({ snapshot }: { snapshot: DoctorSnapshot | null }) {
  if (!snapshot) return null;
  const { user_profile, portfolio_summary, wealth_metrics } = snapshot;
  return (
    <div className="rounded-2xl border border-border glass p-5">
      <h2 className="text-sm font-bold text-foreground flex items-center gap-2 mb-4">
        <Wallet size={16} className="text-primary" />
        Portfolio Snapshot
        <span className="text-[9px] font-mono text-muted-foreground">
          {user_profile.risk_profile} profile
        </span>
      </h2>
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <MetricCard title="Portfolio Value" value={portfolio_summary.total_value} icon={Wallet} format="currency" />
        <MetricCard title="Total Invested" value={portfolio_summary.total_invested} icon={DollarSign} format="currency" />
        <MetricCard title="P&L" value={portfolio_summary.total_pnl} icon={TrendingUp} format="currency"
          color={portfolio_summary.total_pnl >= 0 ? "text-success" : "text-danger"} />
        <MetricCard title="Return" value={portfolio_summary.return_percentage} icon={Activity} format="percent"
          color={portfolio_summary.return_percentage >= 0 ? "text-success" : "text-danger"} />
        <MetricCard title="Holdings" value={portfolio_summary.holdings_count} icon={BarChart3} />
        <MetricCard title="Net Worth" value={portfolio_summary.net_worth} icon={Award} format="currency" />
      </div>
    </div>
  );
}

function GoalSnapshotCard({ snapshot }: { snapshot: DoctorSnapshot | null }) {
  if (!snapshot) return null;
  const { goal_summary, retirement, cash_flow } = snapshot;
  return (
    <div className="rounded-2xl border border-border glass p-5">
      <h2 className="text-sm font-bold text-foreground flex items-center gap-2 mb-4">
        <Target size={16} className="text-primary" />
        Goal Snapshot
        <span className="text-[9px] font-mono text-muted-foreground">{goal_summary.alerts_count} alerts</span>
      </h2>
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        <MetricCard title="Goals" value={goal_summary.goal_count} icon={Target} />
        <MetricCard title="Success Probability" value={goal_summary.success_probability} icon={Gauge} format="percent" />
        <MetricCard title="Funding Ratio" value={goal_summary.funding_ratio} icon={Coins} format="percent" />
        <MetricCard title="SIP Gap" value={goal_summary.monthly_sip_gap} icon={AlertCircle} format="currency"
          color={goal_summary.monthly_sip_gap > 0 ? "text-warning" : "text-success"} />
        <MetricCard title="Retirement" value={retirement.readiness_score} icon={Briefcase} />
        <MetricCard title="Savings Rate" value={cash_flow.savings_rate} icon={PiggyBank} format="percent" />
        <MetricCard title="Debt Score" value={cash_flow.debt_burden_score} icon={TrendingDown} />
        <MetricCard title="Surplus" value={cash_flow.investment_surplus} icon={Coins} format="currency" />
        <MetricCard title="Emergency Fund" value={snapshot.emergency_fund.months_coverage} icon={Shield}
          subtitle="months" format="number" />
        <MetricCard title="Tax Efficiency" value={snapshot.efficiency.tax_efficiency_score} icon={Shield} />
      </div>
    </div>
  );
}

function ScoreMeterPanel({ scores, grade, confidence }: {
  scores: any; grade: string; confidence: any;
}) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
      {/* Grade */}
      <div className="rounded-2xl border border-border glass p-5 flex flex-col items-center justify-center col-span-2 sm:col-span-1">
        <p className="text-[9px] font-semibold text-muted uppercase tracking-wider mb-2">Portfolio Grade</p>
        <div className={clsx(
          "w-20 h-20 rounded-2xl flex items-center justify-center border-2 text-3xl font-black mb-2",
          getGradeBg(grade), getGradeColor(grade)
        )}>
          {grade}
        </div>
        <p className={clsx("text-xs font-semibold", getGradeColor(grade))}>
          {grade === "A+" ? "Exceptional" : grade === "A" ? "Excellent" : grade === "B+" ? "Good" : grade === "B" ? "Fair" : "Needs Work"}
        </p>
      </div>
      {/* Gauges */}
      <div className="rounded-2xl border border-border glass p-4 flex flex-col items-center justify-center">
        <ScoreGauge value={scores.health_score} size={80} label="Health" />
      </div>
      <div className="rounded-2xl border border-border glass p-4 flex flex-col items-center justify-center">
        <ScoreGauge value={scores.risk_score} size={80} label="Risk" color="var(--warning)" />
      </div>
      <div className="rounded-2xl border border-border glass p-4 flex flex-col items-center justify-center">
        <ScoreGauge value={scores.diversification_score} size={80} label="Diversif." />
      </div>
      <div className="rounded-2xl border border-border glass p-4 flex flex-col items-center justify-center">
        <ScoreGauge value={scores.financial_freedom_score} size={80} label="Freedom" />
      </div>
      {/* Gauge row 2 */}
      <div className="rounded-2xl border border-border glass p-4 flex flex-col items-center justify-center">
        <ScoreGauge value={scores.crash_survival_score} size={80} label="Crash Surv." />
      </div>
      <div className="rounded-2xl border border-border glass p-4 flex flex-col items-center justify-center">
        <ScoreGauge value={scores.goal_readiness_score} size={80} label="Goals" />
      </div>
    </div>
  );
}

function ConfidenceBadge({ confidence }: { confidence: any }) {
  if (!confidence) return null;
  const score = confidence.ai_confidence || 0;
  return (
    <div className="rounded-2xl border border-border glass p-4">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-xs font-bold text-foreground flex items-center gap-1.5">
          <Brain size={14} className="text-primary" />
          Response Confidence
        </h3>
        <span className={clsx("text-sm font-bold font-mono", getScoreColor(score))}>{score}%</span>
      </div>
      <div className="space-y-2">
        <ConfidenceBar label="Data Completeness" value={confidence.data_completeness} />
        <ConfidenceBar label="Calculation Confidence" value={confidence.calculation_confidence} />
        <ConfidenceBar label="Freshness Score" value={confidence.freshness_score} />
      </div>
      {score < 60 && (
        <p className="text-[10px] text-warning mt-2 flex items-center gap-1">
          <AlertTriangle size={10} />
          Recommendation based on limited data
        </p>
      )}
    </div>
  );
}

function ConfidenceBar({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <div className="flex justify-between text-[9px] text-muted-foreground mb-1">
        <span>{label}</span>
        <span className="font-mono">{value}%</span>
      </div>
      <div className="h-1.5 rounded-full bg-border overflow-hidden">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${value}%` }}
          transition={{ duration: 1, delay: 0.2 }}
          className={clsx("h-full rounded-full", value >= 80 ? "bg-success" : value >= 50 ? "bg-warning" : "bg-danger")}
        />
      </div>
    </div>
  );
}

function ActionCenterPanel({ actionCenter }: { actionCenter: DoctorActionCenter }) {
  if (!actionCenter || actionCenter.priority_actions.length === 0) return null;

  return (
    <div className="rounded-2xl border border-border glass p-5">
      <h2 className="text-sm font-bold text-foreground flex items-center gap-2 mb-4">
        <Lightbulb size={16} className="text-primary" />
        Action Center
      </h2>

      {/* Priority Actions */}
      {actionCenter.priority_actions.length > 0 && (
        <div className="mb-4">
          <h3 className="text-[10px] font-semibold text-muted uppercase tracking-wider mb-2">Priority Actions</h3>
          <div className="space-y-2">
            {actionCenter.priority_actions.map((action, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.05 }}
                className="flex items-start gap-3 p-3 rounded-xl border border-primary/10 bg-primary/5"
              >
                <span className="w-5 h-5 rounded-lg bg-primary/10 flex items-center justify-center text-[9px] font-bold border border-primary/20 shrink-0">
                  {i + 1}
                </span>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-semibold text-foreground">{action.action}</p>
                  <p className="text-[10px] text-muted-foreground mt-0.5">{action.detail}</p>
                  <p className="text-[9px] text-success mt-1 flex items-center gap-1">
                    <ArrowUp size={10} /> {action.impact}
                  </p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      )}

      {/* Quick Wins */}
      {actionCenter.quick_wins.length > 0 && (
        <div className="mb-4">
          <h3 className="text-[10px] font-semibold text-muted uppercase tracking-wider mb-2">⚡ Quick Wins</h3>
          <div className="space-y-1.5">
            {actionCenter.quick_wins.map((win, i) => (
              <div key={i} className="flex items-center gap-2 text-[10px] text-foreground">
                <span className="w-1 h-1 rounded-full bg-success shrink-0" />
                {win}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Risk Warnings */}
      {actionCenter.risk_warnings.length > 0 && (
        <div>
          <h3 className="text-[10px] font-semibold text-muted uppercase tracking-wider mb-2">⚠️ Risk Warnings</h3>
          <div className="space-y-1.5">
            {actionCenter.risk_warnings.map((warn, i) => (
              <div key={i} className="flex items-center gap-2 text-[10px] text-warning">
                <AlertTriangle size={10} className="shrink-0" />
                {warn}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function SourceVerification({ snapshot }: { snapshot: DoctorSnapshot | null }) {
  if (!snapshot) return null;
  const sources = snapshot.data_sources || [];
  const portfolio = snapshot.portfolio_summary;
  const goals = snapshot.goal_summary;
  const risk = snapshot.risk_metrics;

  const metricsCount = 27; // total metrics calculated
  const holdingsCount = portfolio.holdings_count;
  const goalsCount = goals.goal_count;
  const sectorsCount = snapshot.diversification_details.sector_count;

  return (
    <div className="rounded-2xl border border-border/50 glass p-3">
      <div className="flex flex-wrap items-center gap-3 text-[9px] text-muted-foreground">
        <span className="flex items-center gap-1">
          <Database size={10} className="text-primary" />
          Based on {metricsCount} portfolio metrics
        </span>
        {holdingsCount > 0 && (
          <span className="flex items-center gap-1">
            <BarChart3 size={10} className="text-primary" />
            {holdingsCount} holdings
          </span>
        )}
        {goalsCount > 0 && (
          <span className="flex items-center gap-1">
            <Target size={10} className="text-primary" />
            {goalsCount} goals
          </span>
        )}
        {sectorsCount > 0 && (
          <span className="flex items-center gap-1">
            <Shield size={10} className="text-primary" />
            {sectorsCount} sectors
          </span>
        )}
        <span className="flex items-center gap-1">
          <Clock size={10} className="text-primary" />
          {sources.length} data sources
        </span>
      </div>
    </div>
  );
}

function SourceList({ sources }: { sources: string[] }) {
  if (!sources || sources.length === 0) return null;
  return (
    <div className="mt-4 pt-4 border-t border-border/50">
      <p className="text-[9px] font-semibold text-muted uppercase mb-2">Data Sources Used</p>
      <div className="flex flex-wrap gap-1.5">
        {sources.map((source, i) => (
          <span key={i} className="px-2 py-0.5 rounded-md bg-primary/5 border border-primary/10 text-[8px] text-muted-foreground font-mono">
            {source.replace(/_/g, " ")}
          </span>
        ))}
      </div>
    </div>
  );
}

function SpecialistChat({ chatHistory, chatLoading, chatMessage, setChatMessage, sendChatMessage, lastChatResponse }: {
  chatHistory: DoctorChatMessage[];
  chatLoading: boolean;
  chatMessage: string;
  setChatMessage: (msg: string) => void;
  sendChatMessage: (msg: string) => void;
  lastChatResponse: DoctorChatResponse | null;
}) {
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatHistory, chatLoading]);

  const suggestedQuestions = [
    "How healthy is my portfolio?",
    "What is my biggest risk?",
    "Am I diversified enough?",
    "Will I reach my retirement goal?",
    "How much SIP should I increase?",
    "What happens in a 20% crash?",
  ];

  return (
    <div className="rounded-2xl border border-border glass overflow-hidden">
      <details className="group" open>
        <summary className="p-5 cursor-pointer flex items-center justify-between hover:bg-white/[0.01] transition-colors">
          <div className="flex items-center gap-2">
            <MessageSquare size={16} className="text-primary" />
            <h2 className="text-sm font-bold text-foreground">AI Doctor Chat</h2>
            <span className="text-[9px] text-muted-foreground hidden sm:inline">
              {lastChatResponse ? `Speaking with ${lastChatResponse.specialist_label}` : "Ask about your finances"}
            </span>
          </div>
          <ChevronDown size={16} className="text-muted-foreground group-open:rotate-180 transition-transform" />
        </summary>

        <div className="px-5 pb-5 space-y-4 border-t border-border/50 pt-4">
          {/* Chat messages */}
          <div className="max-h-[400px] overflow-y-auto space-y-3 pr-2 scrollbar-thin">
            {chatHistory.length === 0 ? (
              <div className="text-center py-8">
                <MessageSquare size={32} className="mx-auto text-muted-foreground/20 mb-3" />
                <p className="text-xs text-muted-foreground mb-4">
                  Ask the AI Doctor anything about your portfolio, goals, or financial health
                </p>
                <div className="flex flex-wrap gap-2 justify-center max-w-lg mx-auto">
                  {suggestedQuestions.map((q) => (
                    <button
                      key={q}
                      onClick={() => sendChatMessage(q)}
                      className="px-3 py-1.5 rounded-lg text-[10px] font-medium border border-border bg-card text-muted-foreground hover:text-foreground hover:border-primary/30 hover:bg-primary/5 transition-all"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              chatHistory.map((msg, i) => (
                <ChatBubble key={i} message={msg} />
              ))
            )}
            {chatLoading && (
              <div className="flex justify-start">
                <div className="px-4 py-3 rounded-xl bg-white/[0.03] border border-border">
                  <div className="flex items-center gap-2">
                    <Loader2 size={12} className="animate-spin text-primary" />
                    <span className="text-[10px] text-muted-foreground">Analyzing your data...</span>
                  </div>
                </div>
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          {/* Chat input */}
          <div className="flex items-center gap-2">
            <input
              value={chatMessage}
              onChange={(e) => setChatMessage(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  sendChatMessage(chatMessage);
                }
              }}
              placeholder="Ask about your portfolio..."
              className="flex-1 h-11 px-4 rounded-xl bg-card border border-border text-sm text-foreground focus:border-primary/40 focus:outline-none transition-colors"
            />
            <button
              onClick={() => sendChatMessage(chatMessage)}
              disabled={chatLoading || !chatMessage.trim()}
              className="h-11 w-11 rounded-xl bg-gradient-to-r from-primary to-success text-primary-foreground flex items-center justify-center hover:shadow-[0_0_20px_rgba(0,255,136,0.3)] transition-all disabled:opacity-50 shrink-0"
            >
              <Send size={16} />
            </button>
          </div>
        </div>
      </details>
    </div>
  );
}

function getDirectAnswerStyle(answer: string): { color: string; bg: string; border: string } {
  const positive = ["YES", "HEALTHY", "LIKELY YES"];
  const neutral = ["LIKELY NO", "YES, BUT ACTION NEEDED", "YES, BUT NEED IMPROVEMENT", "NEEDS ATTENTION", "MODERATELY HEALTHY"];
  const negative = ["NO", "UNHEALTHY"];

  if (positive.includes(answer)) return { color: "var(--success)", bg: "rgba(0,255,136,0.08)", border: "rgba(0,255,136,0.2)" };
  if (neutral.includes(answer)) return { color: "var(--warning)", bg: "rgba(255,170,0,0.08)", border: "rgba(255,170,0,0.2)" };
  if (negative.includes(answer)) return { color: "var(--danger)", bg: "rgba(255,77,77,0.08)", border: "rgba(255,77,77,0.2)" };
  return { color: "var(--muted-foreground)", bg: "rgba(255,255,255,0.03)", border: "var(--border)" };
}

function getDirectAnswerIcon(answer: string): string {
  const positive = ["YES", "HEALTHY", "LIKELY YES"];
  const neutral = ["LIKELY NO", "YES, BUT ACTION NEEDED", "YES, BUT NEED IMPROVEMENT", "NEEDS ATTENTION", "MODERATELY HEALTHY"];
  const negative = ["NO", "UNHEALTHY"];
  if (positive.includes(answer)) return "✅";
  if (neutral.includes(answer)) return "⚠️";
  if (negative.includes(answer)) return "🔴";
  return "❓";
}

function ChatBubble({ message }: { message: DoctorChatMessage }) {
  const isUser = message.role === "user";

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className={clsx("flex", isUser ? "justify-end" : "justify-start")}
    >
      <div className={clsx(
        "max-w-[85%] px-4 py-3 rounded-xl text-xs leading-relaxed",
        isUser
          ? "bg-primary/10 border border-primary/20 text-foreground"
          : "bg-white/[0.03] border border-border text-muted-foreground"
      )}>
        {isUser ? (
          <>
            <p className="text-[8px] font-semibold text-muted uppercase mb-1">You</p>
            <p className="text-foreground">{message.content}</p>
          </>
        ) : (
          <>
            <div className="flex items-center gap-2 mb-2">
              <span className="text-[8px] font-semibold text-primary uppercase">AI Doctor</span>
              {message.specialist && (
                <span className="text-[7px] font-medium text-muted-foreground bg-white/[0.03] px-1.5 py-0.5 rounded border border-border/50">
                  {message.specialist}
                </span>
              )}
            </div>

            {/* ── DIRECT ANSWER (for YES/NO questions) ── */}
            {message.ui?.direct_answer && (
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ type: "spring", stiffness: 300, damping: 20 }}
                className="rounded-xl p-3 mb-3 border"
                style={{
                  borderColor: getDirectAnswerStyle(message.ui.direct_answer).border,
                  backgroundColor: getDirectAnswerStyle(message.ui.direct_answer).bg,
                }}
              >
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-lg">{getDirectAnswerIcon(message.ui.direct_answer)}</span>
                  <span
                    className="text-sm font-black tracking-tight uppercase"
                    style={{ color: getDirectAnswerStyle(message.ui.direct_answer).color }}
                  >
                    {message.ui.direct_answer}
                  </span>
                  {message.ui.decision_type === "YES_NO_DECISION" && (
                    <span className="text-[7px] font-medium text-muted-foreground uppercase ml-auto opacity-60">
                      Direct Answer
                    </span>
                  )}
                </div>
                {message.ui.decision_reason && (
                  <p className="text-[10px] text-foreground/80 leading-relaxed">{message.ui.decision_reason}</p>
                )}
              </motion.div>
            )}

            <p className="text-foreground/90">{message.content}</p>

            {/* Key Findings */}
            {message.ui?.key_findings && message.ui.key_findings.length > 0 && (
              <div className="mt-2 pt-2 border-t border-border/30">
                <p className="text-[8px] font-semibold text-muted uppercase mb-1">Key Findings</p>
                <ul className="space-y-0.5">
                  {message.ui.key_findings.slice(0, 4).map((f, i) => (
                    <li key={i} className="flex items-start gap-1.5 text-[10px]">
                      <span className="w-1 h-1 rounded-full bg-primary mt-1.5 shrink-0" />
                      {f}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Recommended Actions */}
            {message.ui?.recommended_actions && message.ui.recommended_actions.length > 0 && (
              <div className="mt-2 pt-2 border-t border-border/30">
                <p className="text-[8px] font-semibold text-muted uppercase mb-1">Recommended Actions</p>
                {message.ui.recommended_actions.slice(0, 3).map((action, i) => (
                  <div key={i} className="flex items-start gap-2 mb-1 text-[10px]">
                    <span className="w-4 h-4 rounded bg-primary/10 flex items-center justify-center text-[7px] font-bold shrink-0 mt-0.5">
                      {i + 1}
                    </span>
                    <div>
                      <p className="text-foreground font-medium">{action.action}</p>
                      <p className="text-muted-foreground">{action.detail}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* ── What Would Change The Answer ── */}
            {message.ui?.what_would_change && (
              <motion.div
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                className="mt-2 pt-2 border-t border-border/30"
              >
                <p className="text-[8px] font-semibold text-muted uppercase mb-1 flex items-center gap-1.5">
                  <Lightbulb size={10} className="text-warning" />
                  What Would Change The Answer?
                </p>
                <p className="text-[10px] text-foreground/80">
                  {message.ui.what_would_change}
                </p>
                {message.ui.what_would_change_probability != null && message.ui.what_would_change_probability > 0 && (
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-[9px] text-muted-foreground">Expected probability after action:</span>
                    <span className={clsx(
                      "text-[10px] font-bold font-mono",
                      message.ui.what_would_change_probability >= 70 ? "text-success" : "text-warning"
                    )}>
                      {message.ui.what_would_change_probability}%
                    </span>
                  </div>
                )}
              </motion.div>
            )}

            {/* Expected Impact & Confidence */}
            <div className="mt-2 pt-2 border-t border-border/30 flex items-center gap-3">
              {message.ui?.expected_impact && (
                <p className="text-[9px] text-success flex items-center gap-1">
                  <ArrowUp size={9} /> {message.ui.expected_impact.slice(0, 60)}...
                </p>
              )}
              {message.ui?.confidence_score != null && (
                <p className={clsx("text-[9px] font-mono ml-auto", getScoreColor(message.ui.confidence_score))}>
                  {message.ui.confidence_score}% confidence
                </p>
              )}
            </div>

            {/* Data sources */}
            {message.ui?.data_sources_used && message.ui.data_sources_used.length > 0 && (
              <SourceList sources={message.ui.data_sources_used} />
            )}
          </>
        )}
      </div>
    </motion.div>
  );
}

function LoadingSkeleton() {
  return (
    <div className="max-w-7xl mx-auto p-6 lg:p-8 space-y-6">
      {[1, 2, 3].map(i => (
        <div key={i} className="rounded-2xl border border-border bg-card/40 p-6 animate-pulse">
          <div className="h-4 w-40 bg-border rounded mb-4" />
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="h-16 bg-border rounded-xl" />
            <div className="h-16 bg-border rounded-xl" />
            <div className="h-16 bg-border rounded-xl" />
            <div className="h-16 bg-border rounded-xl" />
          </div>
        </div>
      ))}
    </div>
  );
}

function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <PageContainer>
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="flex flex-col items-center justify-center py-16 px-6"
      >
        <div className="w-16 h-16 rounded-2xl flex items-center justify-center mb-4 border border-danger/20 bg-danger/10">
          <AlertCircle size={28} className="text-danger" />
        </div>
        <h3 className="text-lg font-bold text-foreground mb-2">AI Doctor Unavailable</h3>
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

// =====================================================
// MAIN PAGE
// =====================================================

export default function PortfolioDoctorPage() {
  const {
    scores, grade, context, snapshot, confidence, actionCenter,
    loading, error, refresh, regenerate,
    chatMessage, chatLoading, chatHistory, lastChatResponse,
    setChatMessage, sendChatMessage, clearChat,
  } = usePortfolioDoctor();

  // ══ Early returns ══
  if (loading && !context) return <LoadingSkeleton />;
  if (error && !context) return <ErrorState message={error} onRetry={refresh} />;

  return (
    <PageContainer>
      {/* ── Header ── */}
      <SectionHeader
        title="Portfolio Doctor"
        description="Real-time Portfolio Intelligence Engine — powered by 27+ calculated financial metrics"
        icon={<Stethoscope size={20} className="text-primary" />}
        action={
          <div className="flex items-center gap-2">
            <button
              onClick={clearChat}
              className="hidden sm:flex h-9 px-3 rounded-xl border border-border text-[10px] font-medium text-muted-foreground hover:text-foreground transition-all items-center gap-1.5"
            >
              Clear Chat
            </button>
            <button
              onClick={regenerate}
              disabled={loading}
              className="h-9 px-4 rounded-xl bg-gradient-to-r from-primary to-success text-primary-foreground text-[10px] font-semibold hover:shadow-[0_0_20px_rgba(0,255,136,0.3)] transition-all flex items-center gap-1.5 disabled:opacity-50"
            >
              <RefreshCw size={12} className={loading ? "animate-spin" : ""} />
              Refresh Analysis
            </button>
          </div>
        }
      />

      {/* ── Source Verification Banner ── */}
      <SourceVerification snapshot={snapshot} />

      {/* ── Portfolio Snapshot Card ── */}
      {snapshot && <SnapshotCard snapshot={snapshot} />}

      {/* ── Goal Snapshot Card ── */}
      {snapshot && <GoalSnapshotCard snapshot={snapshot} />}

      {/* ── Score Meters ── */}
      <ScoreMeterPanel scores={scores} grade={grade} confidence={confidence} />

      {/* ── Two-column layout: Action Center + Confidence ── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2">
          <ActionCenterPanel actionCenter={actionCenter} />
        </div>
        <div>
          <ConfidenceBadge confidence={confidence} />
        </div>
      </div>

      {/* ── AI Doctor Chat ── */}
      <SpecialistChat
        chatHistory={chatHistory}
        chatLoading={chatLoading}
        chatMessage={chatMessage}
        setChatMessage={setChatMessage}
        sendChatMessage={sendChatMessage}
        lastChatResponse={lastChatResponse}
      />

      {/* ── Empty State ── */}
      {!context && !loading && (
        <div className="flex flex-col items-center justify-center py-16">
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: "spring", stiffness: 200, damping: 15 }}
            className="w-20 h-20 rounded-2xl bg-primary/5 border border-primary/10 flex items-center justify-center mb-6"
          >
            <Stethoscope size={36} className="text-primary" />
          </motion.div>
          <h2 className="text-xl font-bold text-foreground mb-2">Welcome to Portfolio Doctor</h2>
          <p className="text-sm text-muted-foreground text-center max-w-md mb-8 leading-relaxed">
            Your personal AI wealth advisor. Get real-time portfolio intelligence,
            goal tracking, risk analysis, and personalized financial guidance.
          </p>
          <button
            onClick={regenerate}
            disabled={loading}
            className="h-12 px-8 rounded-xl bg-gradient-to-r from-primary to-success text-primary-foreground text-sm font-semibold hover:shadow-[0_0_25px_rgba(0,255,136,0.4)] transition-all flex items-center gap-2 disabled:opacity-50"
          >
            {loading ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} />}
            {loading ? "Analyzing..." : "Start Analysis"}
          </button>
        </div>
      )}
    </PageContainer>
  );
}
