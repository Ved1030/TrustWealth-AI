"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { clsx } from "clsx";
import { PageContainer, SectionHeader } from "@/components/layout/PageContainer";
import {
  Eye, TrendingUp, TrendingDown, Star, Search, Zap,
  AlertTriangle, AlertCircle, Shield, Activity,
  BarChart3, RefreshCw, Loader2, ChevronDown,
  Lightbulb, AlertOctagon, ArrowUp, ArrowDown,
  Wallet, Target, Gauge, Award,
  DollarSign, Briefcase, PieChart, LineChart,
  X, Plus, Info, Sparkles,
  Brain, Database, Clock, Coins, Trash2,
} from "lucide-react";
import { useWatchlist } from "@/hooks/useWatchlist";
import type {
  WatchlistItem, WatchlistAIScore, PortfolioImpactResult,
  WatchlistAlert, WatchlistOpportunity,
} from "@/types/watchlist";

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

function getScoreColor(score: number): string {
  if (score == null || isNaN(score)) return "text-muted-foreground";
  if (score >= 80) return "text-success";
  if (score >= 60) return "text-warning";
  return "text-danger";
}

function getScoreBg(score: number): string {
  if (score == null || isNaN(score)) return "bg-white/[0.02] border-border";
  if (score >= 80) return "bg-success/5 border-success/20";
  if (score >= 60) return "bg-warning/5 border-warning/20";
  return "bg-danger/5 border-danger/20";
}

function getProgressColor(score: number): string {
  if (score >= 80) return "var(--success)";
  if (score >= 60) return "var(--warning)";
  return "var(--danger)";
}

function getRecColor(rec: string): string {
  if (rec === "STRONG_BUY") return "text-success";
  if (rec === "BUY") return "text-success";
  if (rec === "HOLD") return "text-warning";
  if (rec === "SELL") return "text-danger";
  if (rec === "AVOID") return "text-danger";
  return "text-muted-foreground";
}

function getRecBg(rec: string): string {
  if (rec === "STRONG_BUY") return "bg-success/10 border-success/20";
  if (rec === "BUY") return "bg-success/5 border-success/15";
  if (rec === "HOLD") return "bg-warning/5 border-warning/15";
  if (rec === "SELL") return "bg-danger/5 border-danger/15";
  if (rec === "AVOID") return "bg-danger/10 border-danger/20";
  return "bg-white/[0.03] border-border/50";
}

// =====================================================
// MINI COMPONENTS
// =====================================================

function ScoreBar({ value, label, color }: { value: number; label?: string; color?: string }) {
  const barColor = color || getProgressColor(value);
  return (
    <div className="flex items-center gap-2">
      {label && <span className="text-[8px] text-muted-foreground w-16 shrink-0">{label}</span>}
      <div className="flex-1 h-1.5 rounded-full bg-border overflow-hidden">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${Math.min(100, Math.max(0, value))}%` }}
          transition={{ duration: 0.8, ease: "easeOut" }}
          className="h-full rounded-full"
          style={{ background: barColor }}
        />
      </div>
      <span className="text-[9px] font-mono text-muted-foreground w-6 text-right">{Math.round(value)}</span>
    </div>
  );
}

function ScoreBadge({ score, size = "sm" }: { score: number; size?: "sm" | "md" | "lg" }) {
  const dim = size === "sm" ? "w-8 h-8 text-[9px]" : size === "md" ? "w-10 h-10 text-xs" : "w-12 h-12 text-sm";
  return (
    <div className={clsx("rounded-lg font-bold flex items-center justify-center shrink-0 font-mono border", dim, getScoreBg(score), getScoreColor(score))}>
      {Math.round(score)}
    </div>
  );
}

function MiniMetric({ label, value, icon: Icon, color }: {
  label: string; value: string | number; icon?: any; color?: string;
}) {
  return (
    <div className="flex items-center gap-1.5 text-[9px] text-muted-foreground">
      {Icon && <Icon size={10} className={color || "text-primary"} />}
      <span>{label}:</span>
      <span className={clsx("font-semibold font-mono", color || "text-foreground")}>{value}</span>
    </div>
  );
}

// =====================================================
// KPI CARD
// =====================================================

function KpiCard({ title, value, icon: Icon, color, subtitle, badge }: {
  title: string; value: string | number; icon: any; color?: string; subtitle?: string; badge?: { text: string; color: string };
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-2xl border border-border glass p-4 hover:bg-white/[0.04] transition-all"
    >
      <div className="flex items-center justify-between mb-2">
        <div className={clsx("w-8 h-8 rounded-lg flex items-center justify-center", color || "bg-primary/5")}>
          <Icon size={14} className={color?.replace("bg-", "text-") || "text-primary"} />
        </div>
        {badge && (
          <span className={clsx("px-1.5 py-0.5 rounded text-[7px] font-semibold uppercase", badge.color)}>
            {badge.text}
          </span>
        )}
      </div>
      <p className={clsx("text-lg font-bold font-mono", color?.replace("bg-", "text-") || "text-foreground")}>{value}</p>
      <p className="text-[9px] text-muted-foreground mt-0.5">{title}</p>
      {subtitle && <p className="text-[8px] text-muted-foreground mt-1">{subtitle}</p>}
    </motion.div>
  );
}

// =====================================================
// OPPORTUNITY CARD
// =====================================================

function OpportunityCard({ opp, rank, onSelect, isSelected }: {
  opp: WatchlistOpportunity; rank: number; onSelect: () => void; isSelected: boolean;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: rank * 0.03 }}
      className={clsx(
        "rounded-xl border p-3 cursor-pointer transition-all",
        isSelected ? "border-primary/30 bg-primary/5 shadow-[0_0_15px_rgba(0,229,255,0.05)]" : "border-border bg-white/[0.02] hover:bg-white/[0.04] hover:border-primary/20"
      )}
      onClick={onSelect}
    >
      <div className="flex items-center gap-3">
        {/* Rank */}
        <div className={clsx(
          "w-7 h-7 rounded-lg flex items-center justify-center text-[9px] font-bold shrink-0 border",
          rank <= 3 ? "bg-success/10 border-success/20 text-success" : "bg-white/[0.03] border-border/50 text-muted-foreground"
        )}>
          #{rank}
        </div>
        {/* Info */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <p className="text-sm font-bold text-foreground truncate">{opp.symbol}</p>
            {opp.company_name && (
              <span className="text-[8px] text-muted-foreground truncate hidden sm:inline">{opp.company_name}</span>
            )}
          </div>
          {/* Mini scores */}
          <div className="flex items-center gap-3 mt-1">
            <span className="text-[9px] font-mono">
              AI: <span className={getScoreColor(opp.ai_score)}>{Math.round(opp.ai_score)}</span>
            </span>
            <span className="text-[9px] font-mono">
              Fit: <span className={getScoreColor(opp.portfolio_fit)}>{Math.round(opp.portfolio_fit)}</span>
            </span>
            <span className="text-[9px] font-mono text-success">
              ↑{opp.expected_upside}%
            </span>
          </div>
        </div>
        {/* Recommendation badge */}
        <div className={clsx(
          "px-2 py-1 rounded-lg text-[8px] font-bold uppercase border shrink-0",
          getRecBg(opp.recommendation), getRecColor(opp.recommendation)
        )}>
          {opp.recommendation === "STRONG_BUY" ? "STRONG BUY" : opp.recommendation}
        </div>
        {/* Confidence */}
        <span className={clsx("text-[9px] font-mono hidden lg:inline", getScoreColor(opp.confidence))}>{opp.confidence}%</span>
      </div>
      {/* Why recommended */}
      {opp.why_recommended.length > 0 && (
        <div className="flex flex-wrap gap-1 mt-2 ml-10">
          {opp.why_recommended.slice(0, 3).map((w, i) => (
            <span key={i} className="px-1.5 py-0.5 rounded bg-primary/5 border border-primary/10 text-[7px] text-muted-foreground">
              ✓ {w}
            </span>
          ))}
        </div>
      )}
      {/* Goal impact */}
      {opp.goal_impact && (
        <div className="mt-1.5 ml-10 text-[8px] text-success flex items-center gap-1">
          <Target size={8} /> {opp.goal_impact}
        </div>
      )}
    </motion.div>
  );
}

// =====================================================
// ALERT BADGE
// =====================================================

function AlertBadge({ alert }: { alert: WatchlistAlert }) {
  const severityColors: Record<string, string> = {
    critical: "bg-danger/10 border-danger/20 text-danger",
    high: "bg-warning/10 border-warning/20 text-warning",
    medium: "bg-primary/5 border-primary/10 text-muted-foreground",
    low: "bg-white/[0.03] border-border/50 text-muted-foreground",
  };
  return (
    <motion.div
      initial={{ opacity: 0, x: -8 }}
      animate={{ opacity: 1, x: 0 }}
      className={clsx("p-2 rounded-lg border text-[9px] leading-relaxed", severityColors[alert.severity] || severityColors.medium)}
    >
      <div className="flex items-center gap-1.5 mb-0.5">
        <AlertTriangle size={9} className="shrink-0" />
        <span className="font-semibold">{alert.title}</span>
        <span className={clsx(
          "ml-auto text-[7px] uppercase px-1 py-0.5 rounded",
          alert.severity === "critical" ? "bg-danger/20" : alert.severity === "high" ? "bg-warning/20" : "bg-white/[0.05]"
        )}>
          {alert.severity}
        </span>
      </div>
      <p className="text-muted-foreground">{alert.message}</p>
    </motion.div>
  );
}

// =====================================================
// SIMULATOR PANEL
// =====================================================

function SimulatorPanel({ symbol, onClose, simulate, simulationResult, setSimulationResult, simulating }: {
  symbol: string;
  onClose: () => void;
  simulate: (symbol: string, amount: number) => Promise<any>;
  simulationResult: PortfolioImpactResult | null;
  setSimulationResult: (r: PortfolioImpactResult | null) => void;
  simulating: boolean;
}) {
  const [amount, setAmount] = useState(10000);
  const presets = [5000, 10000, 25000, 50000];

  const handleSimulate = async () => {
    await simulate(symbol, amount);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-2xl border border-border glass p-5"
    >
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
          <Zap size={16} className="text-primary" />
          What Happens If I Buy {symbol}?
        </h3>
        <button onClick={onClose} className="p-1 rounded-lg hover:bg-white/[0.05] transition-colors">
          <X size={14} className="text-muted-foreground" />
        </button>
      </div>

      {/* Amount selector */}
      <div className="flex flex-wrap gap-2 mb-4">
        {presets.map((p) => (
          <button
            key={p}
            onClick={() => setAmount(p)}
            className={clsx(
              "px-4 py-1.5 rounded-lg text-[10px] font-semibold border transition-all",
              amount === p ? "border-primary bg-primary/10 text-primary" : "border-border text-muted-foreground hover:text-foreground"
            )}
          >
            {formatCurrency(p)}
          </button>
        ))}
        <input
          type="number"
          value={amount}
          onChange={(e) => setAmount(Number(e.target.value))}
          className="w-20 h-7 px-2 rounded-lg bg-card border border-border text-[10px] text-foreground font-mono focus:border-primary/40 outline-none"
          placeholder="Custom"
        />
        <button
          onClick={handleSimulate}
          disabled={simulating || amount <= 0}
          className="px-4 py-1.5 rounded-lg bg-gradient-to-r from-primary to-success text-primary-foreground text-[10px] font-semibold hover:shadow-[0_0_15px_rgba(0,255,136,0.2)] transition-all disabled:opacity-50 flex items-center gap-1"
        >
          {simulating ? <Loader2 size={10} className="animate-spin" /> : <Zap size={10} />}
          Simulate
        </button>
      </div>

      {/* Results */}
      <AnimatePresence>
        {simulationResult && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            className="space-y-2 overflow-hidden"
          >
            <p className="text-[9px] font-semibold text-muted uppercase mb-2">
              Invest {formatCurrency(simulationResult.investment_amount)} in {symbol}
            </p>

            <ImpactRow label="Diversification" before={simulationResult.current_diversification} after={simulationResult.new_diversification} higher="better" />
            <ImpactRow label="Risk" before={simulationResult.current_risk} after={simulationResult.new_risk} higher="worse" />
            <ImpactRow label="Goal Probability" before={simulationResult.current_goal_probability} after={simulationResult.new_goal_probability} higher="better" />
            <ImpactRow label="Expected Return" before={simulationResult.current_return} after={simulationResult.new_return} suffix="%" higher="better" />
            <ImpactRow label="Sector Exposure" before={simulationResult.current_sector_exposure} after={simulationResult.new_sector_exposure} suffix="%" higher="worse" />

            {/* Goal impacts */}
            {simulationResult.goal_impacts.length > 0 && (
              <div className="mt-3 pt-3 border-t border-border/30">
                <p className="text-[8px] font-semibold text-muted uppercase mb-2">Goal Impact Analysis</p>
                {simulationResult.goal_impacts.map((g, i) => (
                  <div key={i} className="flex items-center justify-between text-[9px] mb-1">
                    <span className="text-muted-foreground">{g.goal_name}</span>
                    <div className="flex items-center gap-2">
                      <span className="text-[8px] text-muted-foreground">{g.reason}</span>
                      <span className={clsx("font-bold font-mono", g.impact_type === "positive" ? "text-success" : g.impact_type === "negative" ? "text-danger" : "text-muted-foreground")}>
                        {g.impact >= 0 ? "+" : ""}{g.impact}%
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {!simulationResult && (
        <p className="text-[9px] text-muted-foreground text-center py-4">
          Select an amount and click Simulate to see the impact on your portfolio
        </p>
      )}
    </motion.div>
  );
}

function ImpactRow({ label, before, after, suffix = "", higher }: {
  label: string; before: number; after: number; suffix?: string; higher: "better" | "worse";
}) {
  const improved = higher === "better" ? after > before : after < before;
  return (
    <div className="flex items-center justify-between text-[10px]">
      <span className="text-muted-foreground">{label}</span>
      <div className="flex items-center gap-2">
        <span className="text-muted-foreground font-mono">{Math.round(before)}{suffix}</span>
        <ArrowUp size={10} className={improved ? "text-success" : "text-danger"} />
        <span className={clsx("font-bold font-mono", improved ? "text-success" : "text-danger")}>{Math.round(after)}{suffix}</span>
      </div>
    </div>
  );
}

// =====================================================
// STOCK DETAIL DRAWER
// =====================================================

function StockDetailDrawer({ symbol, intel, onClose }: {
  symbol: string; intel: WatchlistAIScore | null; onClose: () => void;
}) {
  if (!intel) {
    return (
      <div className="rounded-2xl border border-border glass p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-bold text-foreground">{symbol}</h3>
          <button onClick={onClose} className="p-1 rounded-lg hover:bg-white/[0.05] transition-colors">
            <X size={14} className="text-muted-foreground" />
          </button>
        </div>
        <div className="flex items-center gap-2 text-[10px] text-muted-foreground">
          <Loader2 size={12} className="animate-spin" /> Loading analysis...
        </div>
      </div>
    );
  }

  const tabs = [
    { id: "overview", label: "Overview" },
    { id: "analysis", label: "AI Analysis" },
    { id: "technical", label: "Technical" },
    { id: "portfolio-impact", label: "Portfolio Impact" },
  ];
  const [activeTab, setActiveTab] = useState("overview");

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-2xl border border-border glass overflow-hidden"
    >
      {/* Header */}
      <div className="p-5 border-b border-border/50">
        <div className="flex items-center justify-between mb-2">
          <div>
            <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
              {intel.symbol}
              {intel.company_name && (
                <span className="text-xs text-muted-foreground font-normal">{intel.company_name}</span>
              )}
            </h2>
            <div className="flex items-center gap-3 mt-1">
              <span className="text-lg font-bold font-mono text-foreground">{formatCurrency(intel.current_price)}</span>
              <span className={clsx("text-[10px] font-semibold font-mono flex items-center gap-0.5", intel.change_percent >= 0 ? "text-success" : "text-danger")}>
                {intel.change_percent >= 0 ? <TrendingUp size={10} /> : <TrendingDown size={10} />}
                {intel.change_percent >= 0 ? "+" : ""}{intel.change_percent}%
              </span>
              <span className={clsx("px-2 py-0.5 rounded text-[8px] font-bold uppercase border", getRecBg(intel.recommendation), getRecColor(intel.recommendation))}>
                {intel.recommendation === "STRONG_BUY" ? "STRONG BUY" : intel.recommendation}
              </span>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-white/[0.05] transition-colors">
            <X size={14} className="text-muted-foreground" />
          </button>
        </div>

        {/* Quick info */}
        <div className="flex flex-wrap gap-3 mt-3">
          <MiniMetric label="Sector" value={intel.sector} icon={PieChart} />
          <MiniMetric label="Industry" value={intel.industry} icon={Briefcase} />
          <MiniMetric label="M Cap" value={intel.market_cap > 0 ? formatCurrency(intel.market_cap) : "N/A"} icon={DollarSign} />
          <MiniMetric label="P/E" value={intel.pe_ratio > 0 ? intel.pe_ratio.toFixed(1) : "N/A"} icon={Activity} />
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-border/30">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={clsx(
              "flex-1 py-2.5 text-[9px] font-semibold uppercase tracking-wider transition-all",
              activeTab === tab.id ? "text-primary border-b-2 border-primary" : "text-muted-foreground hover:text-foreground"
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab content */}
      <div className="p-5">
        {activeTab === "overview" && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="p-3 rounded-xl bg-white/[0.02] border border-border">
                <p className="text-[8px] text-muted-foreground uppercase mb-1">AI Score</p>
                <p className={clsx("text-lg font-bold font-mono", getScoreColor(intel.ai_score))}>{Math.round(intel.ai_score)}</p>
              </div>
              <div className="p-3 rounded-xl bg-white/[0.02] border border-border">
                <p className="text-[8px] text-muted-foreground uppercase mb-1">Confidence</p>
                <p className={clsx("text-lg font-bold font-mono", getScoreColor(intel.confidence_score))}>{Math.round(intel.confidence_score)}%</p>
              </div>
              <div className="p-3 rounded-xl bg-white/[0.02] border border-border">
                <p className="text-[8px] text-muted-foreground uppercase mb-1">Performance</p>
                <p className={clsx("text-lg font-bold font-mono", getScoreColor(intel.performance_score))}>{Math.round(intel.performance_score)}</p>
              </div>
            </div>

            <div className="space-y-1.5">
              <p className="text-[8px] font-semibold text-muted uppercase mb-2">Why This Stock For You?</p>
              {intel.why_this_stock.length > 0 ? intel.why_this_stock.map((w, i) => (
                <div key={i} className="flex items-center gap-1.5 text-[9px] text-foreground/80">
                  <span className="w-1 h-1 rounded-full bg-success shrink-0" />
                  {w}
                </div>
              )) : (
                <p className="text-[9px] text-muted-foreground">{intel.recommendation_reason}</p>
              )}
            </div>

            {intel.why_not_reasons.length > 0 && (
              <div className="space-y-1.5">
                <p className="text-[8px] font-semibold text-muted uppercase mb-2">⚠️ Concerns</p>
                {intel.why_not_reasons.map((w, i) => (
                  <div key={i} className="flex items-center gap-1.5 text-[9px] text-warning">
                    <AlertTriangle size={8} className="shrink-0" />
                    {w}
                  </div>
                ))}
              </div>
            )}

            <div className="space-y-1.5">
              <p className="text-[8px] font-semibold text-muted uppercase mb-2">Entry Zone</p>
              <div className="grid grid-cols-3 gap-2">
                <div className="p-2 rounded-lg bg-white/[0.02] border border-border text-center">
                  <p className="text-[7px] text-muted-foreground">Buy Zone</p>
                  <p className="text-[10px] font-bold text-success font-mono">{formatCurrency(intel.buy_zone_low)}–{formatCurrency(intel.buy_zone_high)}</p>
                </div>
                <div className="p-2 rounded-lg bg-white/[0.02] border border-border text-center">
                  <p className="text-[7px] text-muted-foreground">Fair Value</p>
                  <p className="text-[10px] font-bold text-foreground font-mono">{formatCurrency(intel.fair_value)}</p>
                </div>
                <div className="p-2 rounded-lg bg-white/[0.02] border border-border text-center">
                  <p className="text-[7px] text-muted-foreground">R:R Ratio</p>
                  <p className="text-[10px] font-bold text-primary font-mono">1:{intel.risk_reward_ratio}</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === "analysis" && (
          <div className="space-y-2">
            <p className="text-[8px] font-semibold text-muted uppercase mb-2">Score Breakdown</p>
            <ScoreBar value={intel.valuation_score} label="Valuation" color="var(--primary)" />
            <ScoreBar value={intel.growth_score} label="Growth" color="var(--success)" />
            <ScoreBar value={intel.momentum_score} label="Momentum" color="var(--warning)" />
            <ScoreBar value={intel.sentiment_score} label="Sentiment" color="var(--muted-foreground)" />
            <ScoreBar value={100 - intel.risk_score} label="Safety" color="var(--info)" />
            <div className="mt-4 p-3 rounded-xl bg-white/[0.02] border border-border">
              <p className="text-[8px] text-muted-foreground mb-1">AI Verdict</p>
              <p className="text-[10px] text-foreground/80 leading-relaxed">{intel.recommendation_reason}</p>
            </div>
          </div>
        )}

        {activeTab === "technical" && (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <TechIndicator label="RSI" value="—" />
              <TechIndicator label="MACD" value="—" />
              <TechIndicator label="Volume" value="—" />
              <TechIndicator label="Volatility" value={intel.change_percent != null ? `${Math.abs(intel.change_percent)}%` : "—"} />
            </div>
            <div className="grid grid-cols-2 gap-2 mt-2">
              <div className="p-2 rounded-lg bg-white/[0.02] border border-border text-center">
                <p className="text-[7px] text-muted-foreground">Support</p>
                <p className="text-[10px] font-bold text-danger font-mono">{formatCurrency(intel.support)}</p>
              </div>
              <div className="p-2 rounded-lg bg-white/[0.02] border border-border text-center">
                <p className="text-[7px] text-muted-foreground">Resistance</p>
                <p className="text-[10px] font-bold text-success font-mono">{formatCurrency(intel.resistance)}</p>
              </div>
            </div>
          </div>
        )}

        {activeTab === "portfolio-impact" && (
          <div className="space-y-3">
            <p className="text-[8px] font-semibold text-muted uppercase mb-2">Portfolio Fit: {Math.round(intel.portfolio_fit_score)}/100</p>
            <div className="space-y-2">
              {intel.why_this_stock.map((w, i) => (
                <div key={i} className="flex items-center gap-1.5 text-[9px] text-foreground/80">
                  <span className="w-1 h-1 rounded-full bg-success shrink-0" />
                  {w}
                </div>
              ))}
            </div>
            {intel.why_not_reasons.map((w, i) => (
              <div key={i} className="flex items-center gap-1.5 text-[9px] text-warning">
                <AlertTriangle size={8} className="shrink-0" /> {w}
              </div>
            ))}
          </div>
        )}
      </div>
    </motion.div>
  );
}

function TechIndicator({ label, value }: { label: string; value: string }) {
  return (
    <div className="p-2 rounded-lg bg-white/[0.02] border border-border flex items-center justify-between">
      <span className="text-[8px] text-muted-foreground">{label}</span>
      <span className="text-[10px] font-bold font-mono text-foreground">{value}</span>
    </div>
  );
}

// =====================================================
// ALERT CENTER
// =====================================================

function AlertCenter({ alerts }: { alerts: WatchlistAlert[] }) {
  const [open, setOpen] = useState(true);
  const unreadCount = alerts.filter((a) => a.severity === "high" || a.severity === "critical").length;

  return (
    <div className="rounded-2xl border border-border glass overflow-hidden">
      <details className="group" open={open}>
        <summary
          className="p-4 cursor-pointer flex items-center justify-between hover:bg-white/[0.01] transition-colors"
          onClick={(e) => { e.preventDefault(); setOpen(!open); }}
        >
          <div className="flex items-center gap-2">
            <AlertCircle size={14} className="text-warning" />
            <h3 className="text-xs font-bold text-foreground">AI Alerts</h3>
            {unreadCount > 0 && (
              <span className="px-1.5 py-0.5 rounded bg-warning/10 border border-warning/20 text-[7px] font-bold text-warning">
                {unreadCount} new
              </span>
            )}
          </div>
          <ChevronDown size={12} className={clsx("text-muted-foreground transition-transform", open && "rotate-180")} />
        </summary>
        <div className="px-4 pb-4 space-y-1.5">
          {alerts.length === 0 ? (
            <p className="text-[9px] text-muted-foreground py-2 text-center">No alerts at this time</p>
          ) : (
            alerts.slice(0, 5).map((alert, i) => <AlertBadge key={i} alert={alert} />)
          )}
        </div>
      </details>
    </div>
  );
}

// =====================================================
// STOCK LIST
// =====================================================

function StockListItem({ item, onSelect, isSelected, onRemove }: {
  item: WatchlistItem; onSelect: () => void; isSelected: boolean; onRemove?: (itemId: string) => void;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      className={clsx(
        "flex items-center justify-between p-3 rounded-xl border transition-all cursor-pointer group",
        isSelected ? "border-primary/30 bg-primary/5" : "border-border/50 bg-white/[0.02] hover:bg-white/[0.04] hover:border-primary/20"
      )}
      onClick={onSelect}
    >
      <div className="flex items-center gap-3">
        <Star size={12} className={clsx(item.ai_score && item.ai_score >= 60 ? "text-warning" : "text-muted-foreground")} />
        <div>
          <p className="text-xs font-bold text-foreground">{item.symbol}</p>
          <p className="text-[8px] text-muted-foreground">{item.company_name}</p>
        </div>
      </div>
      <div className="flex items-center gap-3">
        <div className="text-right">
          <p className="text-xs font-bold font-mono text-foreground">
            {item.current_price != null ? formatCurrency(item.current_price) : "—"}
          </p>
          {item.change_percent != null && (
            <p className={clsx("text-[9px] font-semibold font-mono flex items-center gap-0.5 justify-end", item.change_percent >= 0 ? "text-success" : "text-danger")}>
              {item.change_percent >= 0 ? <TrendingUp size={8} /> : <TrendingDown size={8} />}
              {item.change_percent >= 0 ? "+" : ""}{item.change_percent}%
            </p>
          )}
        </div>
        <ScoreBadge score={item.ai_score ?? 0} size="sm" />
        {item.recommendation && (
          <span className={clsx("px-1.5 py-0.5 rounded text-[7px] font-bold uppercase border", getRecBg(item.recommendation), getRecColor(item.recommendation))}>
            {item.recommendation === "STRONG_BUY" ? "SB" : item.recommendation.slice(0, 2)}
          </span>
        )}
        {/* Delete button */}
        {onRemove && (
          <button
            onClick={(e) => { e.stopPropagation(); onRemove(item.id); }}
            className="p-1.5 rounded-lg opacity-0 group-hover:opacity-100 hover:bg-danger/10 transition-all"
            title={`Remove ${item.symbol} from watchlist`}
          >
            <Trash2 size={12} className="text-danger" />
          </button>
        )}
      </div>
    </motion.div>
  );
}

// =====================================================
// LOADING / ERROR
// =====================================================

function LoadSkeleton() {
  return (
    <div className="max-w-7xl mx-auto p-6 lg:p-8 space-y-6">
      {[1, 2, 3].map((i) => (
        <div key={i} className="rounded-2xl border border-border bg-card/40 p-6 animate-pulse">
          <div className="h-4 w-40 bg-border rounded mb-4" />
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((j) => (
              <div key={j} className="h-16 bg-border rounded-xl" />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

function ErrorCard({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center py-16">
      <div className="w-14 h-14 rounded-2xl flex items-center justify-center mb-4 border border-danger/20 bg-danger/10">
        <AlertCircle size={24} className="text-danger" />
      </div>
      <p className="text-sm text-muted-foreground mb-4">{message}</p>
      <button onClick={onRetry} className="px-4 py-2 rounded-xl text-xs font-semibold border border-border bg-card hover:bg-white/[0.05] transition-all">
        Retry
      </button>
    </div>
  );
}

// =====================================================
// STOCK SEARCH INPUT
// =====================================================

const POPULAR_STOCKS = [
  { symbol: "RELIANCE", name: "Reliance Industries", sector: "Energy" },
  { symbol: "TCS", name: "Tata Consultancy Services", sector: "IT" },
  { symbol: "HDFCBANK", name: "HDFC Bank", sector: "Banking" },
  { symbol: "INFY", name: "Infosys", sector: "IT" },
  { symbol: "ICICIBANK", name: "ICICI Bank", sector: "Banking" },
  { symbol: "SBIN", name: "State Bank of India", sector: "Banking" },
  { symbol: "ITC", name: "ITC", sector: "FMCG" },
  { symbol: "HINDUNILVR", name: "Hindustan Unilever", sector: "FMCG" },
  { symbol: "LT", name: "Larsen & Toubro", sector: "Infrastructure" },
  { symbol: "BHARTIARTL", name: "Bharti Airtel", sector: "Telecom" },
  { symbol: "MARUTI", name: "Maruti Suzuki", sector: "Automotive" },
  { symbol: "SUNPHARMA", name: "Sun Pharma", sector: "Pharma" },
  { symbol: "TATAMOTORS", name: "Tata Motors", sector: "Automotive" },
  { symbol: "BAJFINANCE", name: "Bajaj Finance", sector: "Financial Services" },
  { symbol: "NTPC", name: "NTPC", sector: "Utilities" },
  { symbol: "ONGC", name: "ONGC", sector: "Oil & Gas" },
  { symbol: "TITAN", name: "Titan", sector: "Consumer Durables" },
  { symbol: "ASIANPAINT", name: "Asian Paints", sector: "Chemicals" },
  { symbol: "TATASTEEL", name: "Tata Steel", sector: "Metals" },
  { symbol: "WIPRO", name: "Wipro", sector: "IT" },
  { symbol: "HCLTECH", name: "HCL Tech", sector: "IT" },
  { symbol: "POWERGRID", name: "Power Grid", sector: "Utilities" },
  { symbol: "ULTRACEMCO", name: "UltraTech Cement", sector: "Infrastructure" },
  { symbol: "NESTLEIND", name: "Nestle India", sector: "FMCG" },
  { symbol: "AXISBANK", name: "Axis Bank", sector: "Banking" },
  { symbol: "KOTAKBANK", name: "Kotak Mahindra Bank", sector: "Banking" },
  { symbol: "M&M", name: "Mahindra & Mahindra", sector: "Automotive" },
  { symbol: "HDFCLIFE", name: "HDFC Life", sector: "Insurance" },
  { symbol: "DIVISLAB", name: "Divi's Labs", sector: "Pharma" },
  { symbol: "DRREDDY", name: "Dr. Reddy's Labs", sector: "Pharma" },
];

function StockSearchInput({ onAdd }: { onAdd: (symbol: string, name: string) => void }) {
  const [query, setQuery] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const [selectedStock, setSelectedStock] = useState<{ symbol: string; name: string } | null>(null);
  const inputRef = useRef<HTMLDivElement>(null);

  const filtered = query.trim().length > 0
    ? POPULAR_STOCKS.filter(
        (s) =>
          s.symbol.toLowerCase().includes(query.toLowerCase()) ||
          s.name.toLowerCase().includes(query.toLowerCase())
      ).slice(0, 8)
    : [];

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (inputRef.current && !inputRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSelectStock = (symbol: string, name: string) => {
    setQuery(`${symbol} — ${name}`);
    setSelectedStock({ symbol, name });
    setIsOpen(false);
  };

  const handleAdd = () => {
    if (selectedStock) {
      onAdd(selectedStock.symbol, selectedStock.name);
      setQuery("");
      setSelectedStock(null);
      setIsOpen(false);
    }
  };

  const handleAddStock = (symbol: string, name: string) => {
    // Direct add from dropdown (same as clicking Add button)
    onAdd(symbol, name);
    setQuery("");
    setSelectedStock(null);
    setIsOpen(false);
  };

  return (
    <div ref={inputRef} className="flex items-center gap-2">
      <div className="relative flex-1">
        <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
        <input
          value={query}
          onChange={(e) => { setQuery(e.target.value); setSelectedStock(null); setIsOpen(true); }}
          onFocus={() => setIsOpen(true)}
          placeholder="Search stocks to add (e.g., RELIANCE, TCS)..."
          className="w-full h-10 pl-9 pr-4 rounded-xl bg-card border border-border text-sm text-foreground placeholder:text-muted-foreground/50 focus:border-primary/40 focus:outline-none transition-colors"
        />
        <AnimatePresence>
          {isOpen && filtered.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              className="absolute z-50 mt-1 left-0 right-0 rounded-xl border border-border bg-card shadow-[0_8px_32px_rgba(0,0,0,0.2)] overflow-hidden"
            >
              {filtered.map((stock) => (
                <button
                  key={stock.symbol}
                  onClick={() => handleSelectStock(stock.symbol, stock.name)}
                  className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-white/[0.05] transition-colors text-left border-b border-border/30 last:border-0"
                >
                  <Plus size={12} className="text-primary shrink-0" />
                  <div>
                    <p className="text-xs font-bold text-foreground">{stock.symbol}</p>
                    <p className="text-[9px] text-muted-foreground">{stock.name} · {stock.sector}</p>
                  </div>
                </button>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      <button
        onClick={handleAdd}
        disabled={!selectedStock}
        className="h-10 px-5 rounded-xl bg-gradient-to-r from-primary to-success text-primary-foreground text-[10px] font-semibold hover:shadow-[0_0_15px_rgba(0,255,136,0.2)] transition-all disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1.5 shrink-0"
      >
        <Plus size={12} />
        Add Stock
      </button>
    </div>
  );
}

// =====================================================
// MAIN PAGE
// =====================================================

export default function WatchlistPage() {
  const {
    items, intelligence, opportunities, alerts, health,
    loading, simulating, error, setError, refresh,
    addStock, removeStock,
    simulate, simulationResult, setSimulationResult,
    selectedSymbol, selectedStockIntel, selectStock, clearSelection,
  } = useWatchlist();

  const [addingStock, setAddingStock] = useState(false);

  // Find selected stock item for detail drawer
  const selectedItem = items.find((i) => i.symbol === selectedSymbol);

  // KPI data
  const totalStocks = items.length;
  const buyCount = opportunities.filter((o) => o.recommendation === "BUY" || o.recommendation === "STRONG_BUY").length;
  const highRiskCount = items.filter((i) => (i.risk_score ?? 0) > 60).length;
  const avgScore = opportunities.length > 0
    ? Math.round(opportunities.reduce((s, o) => s + o.ai_score, 0) / opportunities.length)
    : 0;
  const bestOpp = opportunities.length > 0 ? opportunities[0] : null;

  const handleAddStock = async (symbol: string, name: string) => {
    if (items.some((i) => i.symbol === symbol)) {
      setError(`${symbol} is already in your watchlist`);
      return;
    }
    setAddingStock(true);
    setError(null);
    try {
      await addStock(symbol, name);
    } catch (e: any) {
      setError(e?.message || `Failed to add ${symbol}. Check that the backend server is running.`);
    } finally {
      setAddingStock(false);
    }
  };

  if (loading && items.length === 0) return <LoadSkeleton />;

  return (
    <PageContainer>
      {/* ── Header ── */}
      <SectionHeader
        title="Watchlist"
        description="AI-powered opportunity center — personalized stock intelligence"
        icon={<Eye size={20} className="text-primary" />}
        action={
          <div className="flex items-center gap-2">
            <button
              onClick={refresh}
              disabled={loading}
              className="h-9 px-4 rounded-xl bg-gradient-to-r from-primary to-success text-primary-foreground text-[10px] font-semibold hover:shadow-[0_0_20px_rgba(0,255,136,0.3)] transition-all flex items-center gap-1.5 disabled:opacity-50"
            >
              <RefreshCw size={12} className={loading ? "animate-spin" : ""} />
              Refresh Intelligence
            </button>
          </div>
        }
      />

      {/* ── Error ── */}
      {error && <ErrorCard message={error} onRetry={refresh} />}

      {/* ── Stock Search / Add ── */}
      <div className="rounded-2xl border border-border glass p-4">
        <StockSearchInput onAdd={handleAddStock} />
        {addingStock && (
          <div className="flex items-center gap-2 text-[10px] text-muted-foreground mt-2">
            <Loader2 size={12} className="animate-spin" />
            Adding stock...
          </div>
        )}
      </div>

      {/* ── KPI Cards ── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <KpiCard
          title="Total Stocks Tracked"
          value={totalStocks}
          icon={Eye}
          badge={totalStocks > 0 ? { text: "Active", color: "bg-success/10 text-success" } : undefined}
        />
        <KpiCard
          title="Buy Opportunities"
          value={buyCount}
          icon={TrendingUp}
          color="bg-success/5"
          subtitle={`${buyCount} high-conviction`}
        />
        <KpiCard
          title="Average AI Score"
          value={avgScore}
          icon={Brain}
          color="bg-primary/5"
          subtitle={avgScore >= 70 ? "Strong Watchlist" : avgScore >= 50 ? "Moderate" : "Needs Review"}
        />
        <KpiCard
          title="High Risk Stocks"
          value={highRiskCount}
          icon={AlertTriangle}
          color="bg-warning/5"
          subtitle={highRiskCount > 0 ? "Needs attention" : "No high risk"}
        />
      </div>

      {/* ── Watchlist Health Meter ── */}
      {health && (
        <div className="rounded-2xl border border-border glass p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Gauge size={14} className="text-primary" />
              <span className="text-xs font-bold text-foreground">Watchlist Health</span>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-[8px] text-muted-foreground">{health.total_stocks} stocks</span>
              <span className={clsx("text-lg font-black font-mono", getScoreColor(health.health_score))}>
                {Math.round(health.health_score)}
              </span>
              <div className="w-24 h-1.5 rounded-full bg-border overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${health.health_score}%` }}
                  transition={{ duration: 1 }}
                  className="h-full rounded-full"
                  style={{ background: getProgressColor(health.health_score) }}
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── Main Content: Two column layout ── */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        {/* Left: Ranked Opportunity Board */}
        <div className="xl:col-span-2 space-y-4">
          {/* Opportunity Board */}
          <div className="rounded-2xl border border-border glass p-4">
            <h2 className="text-xs font-bold text-foreground flex items-center gap-2 mb-4">
              <Sparkles size={14} className="text-primary" />
              AI Opportunity Ranking
              <span className="text-[8px] font-mono text-muted-foreground">Sorted by AI Score</span>
            </h2>

            <AnimatePresence mode="popLayout">
              {opportunities.length > 0 ? (
                <div className="space-y-2">
                  {opportunities.map((opp) => (
                    <OpportunityCard
                      key={opp.symbol}
                      opp={opp}
                      rank={opp.rank}
                      onSelect={() => selectStock(opp.symbol)}
                      isSelected={selectedSymbol === opp.symbol}
                    />
                  ))}
                </div>
              ) : (
                totalStocks > 0 ? (
                  <p className="text-[10px] text-muted-foreground text-center py-6">Computing AI scores...</p>
                ) : (
                  <div className="text-center py-8">
                    <Eye size={28} className="mx-auto text-muted-foreground/20 mb-3" />
                    <p className="text-xs text-muted-foreground mb-2">Your watchlist is empty</p>
                    <p className="text-[9px] text-muted-foreground/60">Add stocks to see AI-powered opportunity analysis</p>
                  </div>
                )
              )}
            </AnimatePresence>
          </div>

          {/* Watchlist Items (compact list) */}
          {items.length > 0 && (
            <div className="rounded-2xl border border-border glass p-4">
              <h3 className="text-xs font-bold text-foreground mb-3 flex items-center gap-2">
                <Eye size={12} className="text-primary" />
                All Tracked Stocks
                <span className="text-[8px] text-muted-foreground">({items.length})</span>
              </h3>
              <div className="space-y-1.5">
                {items.map((item) => (
                  <StockListItem
                    key={item.id}
                    item={item}
                    onSelect={() => selectStock(item.symbol)}
                    isSelected={selectedSymbol === item.symbol}
                    onRemove={(id) => {
                      if (selectedSymbol === item.symbol) clearSelection();
                      removeStock(id);
                    }}
                  />
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right: Detail Panel + Alerts */}
        <div className="space-y-4">
          {/* Alert Center */}
          <AlertCenter alerts={alerts} />

          {/* Stock Detail / Simulator */}
          <AnimatePresence mode="popLayout">
            {selectedSymbol ? (
              <div className="space-y-4">
                <StockDetailDrawer
                  symbol={selectedSymbol}
                  intel={selectedStockIntel}
                  onClose={clearSelection}
                />
                <SimulatorPanel
                  symbol={selectedSymbol}
                  onClose={clearSelection}
                  simulate={simulate}
                  simulationResult={simulationResult}
                  setSimulationResult={setSimulationResult}
                  simulating={simulating}
                />
              </div>
            ) : (
              opportunities.length > 0 && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="rounded-2xl border border-border/50 glass p-5 text-center"
                >
                  <Lightbulb size={24} className="mx-auto text-muted-foreground/20 mb-2" />
                  <p className="text-xs text-foreground font-medium mb-1">Select a stock</p>
                  <p className="text-[9px] text-muted-foreground">Click any stock to see detailed analysis, simulation, and personalized insights</p>
                </motion.div>
              )
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* ── Data Source Footer ── */}
      <div className="rounded-2xl border border-border/50 glass p-3">
        <div className="flex flex-wrap items-center gap-3 text-[8px] text-muted-foreground">
          <span className="flex items-center gap-1">
            <Database size={8} className="text-primary" />
            Powered by Watchlist Intelligence Engine
          </span>
          <span className="flex items-center gap-1">
            <Brain size={8} className="text-primary" />
            Personalized using your portfolio, goals & risk profile
          </span>
          <span className="flex items-center gap-1">
            <Clock size={8} className="text-primary" />
            Real-time AI scores
          </span>
        </div>
      </div>
    </PageContainer>
  );
}
