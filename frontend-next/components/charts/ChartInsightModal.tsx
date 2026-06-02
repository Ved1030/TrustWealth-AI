"use client";

import { useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  X, Info, AlertTriangle, BookOpen, BrainCircuit,
  Briefcase, TrendingUp, ShieldCheck, Lightbulb,
  ChevronDown, ChevronRight, Sparkles, User,
  GraduationCap, BarChart3, Target, Gauge, Activity,
} from "lucide-react";
import { clsx } from "clsx";
import type { ChartExplanation, ChartMetadata, PortfolioContext } from "@/services/chartExplanation";

interface ChartInsightModalProps {
  isOpen: boolean;
  onClose: () => void;
  explanation: ChartExplanation | null;
  chart: ChartMetadata;
  loading?: boolean;
}

// ═══════════════════════════════════════════
// SECTION DEFINITIONS
// ═══════════════════════════════════════════

interface SectionDef {
  id: string;
  label: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
  contentKey: keyof ChartExplanation;
  badge?: "beginner" | "advanced" | "action";
}

const SECTIONS: SectionDef[] = [
  { id: "what-is-it", label: "What Is This?", icon: Info, contentKey: "whatIsIt" },
  { id: "why-important", label: "Why Is It Important?", icon: AlertTriangle, contentKey: "whyImportant" },
  { id: "interpretation", label: "How to Interpret", icon: BookOpen, contentKey: "interpretation" },
  { id: "current-analysis", label: "Current Data Analysis", icon: BarChart3, contentKey: "currentAnalysis" },
  { id: "beginner", label: "Explain Like I'm New", icon: User, contentKey: "beginnerExplanation", badge: "beginner" },
  { id: "advanced", label: "Advanced Analysis", icon: GraduationCap, contentKey: "advancedExplanation", badge: "advanced" },
  { id: "portfolio-impact", label: "Portfolio Impact", icon: Briefcase, contentKey: "portfolioImpact" },
  { id: "risk-impact", label: "Risk Impact", icon: ShieldCheck, contentKey: "riskImpact" },
  { id: "recommendation", label: "Recommendation", icon: Lightbulb, contentKey: "recommendation", badge: "action" },
];

// ═══════════════════════════════════════════
// CONFIDENCE BADGE
// ═══════════════════════════════════════════

function ConfidenceBadge({ level, reason }: { level: string; reason: string }) {
  const colorMap: Record<string, string> = {
    High: "text-success bg-success/10 border-success/20",
    Moderate: "text-warning bg-warning/10 border-warning/20",
    Low: "text-muted bg-white/[0.03] border-border/50",
  };

  return (
    <div className={clsx(
      "flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[10px] font-semibold",
      colorMap[level] || "text-muted bg-white/[0.03] border-border/50"
    )}>
      <Gauge size={10} />
      <span>{level} Confidence</span>
      {reason && (
        <span className="text-muted font-normal ml-1">— {reason}</span>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════
// MAIN COMPONENT
// ═══════════════════════════════════════════

export function ChartInsightModal({
  isOpen,
  onClose,
  explanation,
  chart,
  loading,
}: ChartInsightModalProps) {
  const [expandedSections, setExpandedSections] = useState<Set<string>>(
    new Set(["what-is-it", "why-important", "interpretation", "current-analysis"])
  );
  const [activeView, setActiveView] = useState<"all" | "beginner" | "advanced">("all");

  const toggleSection = useCallback((id: string) => {
    setExpandedSections(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const expandAll = useCallback(() => {
    setExpandedSections(new Set(SECTIONS.map(s => s.id)));
  }, []);

  const collapseAll = useCallback(() => {
    setExpandedSections(new Set());
  }, []);

  if (!isOpen) return null;

  const filteredSections = activeView === "beginner"
    ? SECTIONS.filter(s => s.badge === "beginner" || !s.badge)
    : activeView === "advanced"
      ? SECTIONS.filter(s => s.badge === "advanced" || s.badge === "action" || s.id === "what-is-it")
      : SECTIONS;

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[100]"
            onClick={onClose}
          />

          {/* Modal */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            transition={{ duration: 0.25, ease: "easeOut" }}
            className="fixed inset-4 md:inset-auto md:top-[5%] md:left-1/2 md:-translate-x-1/2 z-[101]
              w-full md:w-[900px] max-h-[90vh] overflow-hidden
              rounded-2xl border border-border/60
              bg-[#0A0F1E]/95 backdrop-blur-2xl
              shadow-[0_0_60px_rgba(0,229,255,0.05)]
              flex flex-col"
          >
            {/* Header */}
            <div className="relative shrink-0 px-6 pt-6 pb-4 border-b border-border/50">
              <div className="flex items-start justify-between">
                <div className="flex-1 min-w-0 pr-8">
                  <div className="flex items-center gap-2 mb-1">
                    <Sparkles size={14} className="text-primary" />
                    <span className="text-[10px] font-semibold text-primary uppercase tracking-widest">
                      Chart Insight
                    </span>
                  </div>
                  <h2 className="text-lg font-bold text-foreground leading-tight">
                    {loading ? "Analyzing..." : explanation?.title || chart.title}
                  </h2>
                  {explanation && (
                    <div className="flex items-center gap-2 mt-2">
                      <ConfidenceBadge level={explanation.confidence} reason={explanation.confidenceReason} />
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={expandAll}
                    className="text-[10px] font-semibold text-muted hover:text-foreground px-2 py-1 rounded-lg hover:bg-white/[0.05] transition-all"
                  >
                    Expand All
                  </button>
                  <button
                    onClick={onClose}
                    className="flex items-center justify-center w-8 h-8 rounded-xl hover:bg-white/[0.08] text-muted hover:text-foreground transition-all"
                  >
                    <X size={16} />
                  </button>
                </div>
              </div>

              {/* View Tabs */}
              <div className="flex items-center gap-1.5 mt-4 bg-white/[0.03] p-1 rounded-xl border border-border/30 w-fit">
                {[
                  { key: "all" as const, label: "All Insights", icon: BrainCircuit },
                  { key: "beginner" as const, label: "Explain Like I'm New", icon: User },
                  { key: "advanced" as const, label: "Advanced", icon: GraduationCap },
                ].map(view => (
                  <button
                    key={view.key}
                    onClick={() => setActiveView(view.key)}
                    className={clsx(
                      "flex items-center gap-1.5 px-3 py-1.5 text-[10px] font-semibold rounded-lg transition-all",
                      activeView === view.key
                        ? "bg-primary/10 text-primary border border-primary/20 shadow-[0_0_10px_rgba(0,229,255,0.1)]"
                        : "text-muted hover:text-foreground border border-transparent"
                    )}
                  >
                    <view.icon size={10} />
                    {view.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto px-6 py-4 space-y-2 scrollbar-thin">
              {loading ? (
                <div className="space-y-4 py-8">
                  {Array.from({ length: 4 }).map((_, i) => (
                    <div key={i} className="h-16 bg-white/[0.03] rounded-xl animate-pulse" />
                  ))}
                </div>
              ) : explanation ? (
                filteredSections.map((section) => {
                  const content = explanation[section.contentKey] as string;
                  const isExpanded = expandedSections.has(section.id);
                  const Icon = section.icon;

                  return (
                    <motion.div
                      key={section.id}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      className={clsx(
                        "rounded-xl border transition-all duration-200 overflow-hidden",
                        isExpanded
                          ? "border-border/60 bg-white/[0.02]"
                          : "border-border/30 bg-transparent hover:bg-white/[0.01]"
                      )}
                    >
                      <button
                        onClick={() => toggleSection(section.id)}
                        className="flex items-center justify-between w-full px-4 py-3 text-left"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className={clsx(
                            "flex items-center justify-center w-7 h-7 rounded-lg shrink-0",
                            isExpanded ? "bg-primary/10" : "bg-white/[0.03]"
                          )}>
                            <Icon size={12} className={isExpanded ? "text-primary" : "text-muted"} />
                          </div>
                          <span className="text-xs font-semibold text-foreground">{section.label}</span>
                          {section.badge && (
                            <span className={clsx(
                              "text-[9px] font-bold px-1.5 py-0.5 rounded-full uppercase tracking-wider",
                              section.badge === "beginner" && "bg-success/10 text-success border border-success/20",
                              section.badge === "advanced" && "bg-purple-500/10 text-purple-400 border border-purple-500/20",
                              section.badge === "action" && "bg-warning/10 text-warning border border-warning/20",
                            )}>
                              {section.badge}
                            </span>
                          )}
                        </div>
                        <ChevronDown
                          size={12}
                          className={clsx(
                            "text-muted transition-transform duration-200 shrink-0 ml-2",
                            isExpanded && "rotate-180"
                          )}
                        />
                      </button>

                      <AnimatePresence initial={false}>
                        {isExpanded && (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: "auto", opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.2 }}
                            className="overflow-hidden"
                          >
                            <div className="px-4 pb-4 pt-0">
                              <div className="pl-9">
                                <div className={clsx(
                                  "p-3 rounded-xl text-[11px] leading-relaxed",
                                  section.badge === "beginner" && "bg-success/[0.02] border border-success/10",
                                  section.badge === "advanced" && "bg-purple-500/[0.02] border border-purple-500/10",
                                  section.badge === "action" && "bg-warning/[0.02] border border-warning/10",
                                  !section.badge && "bg-white/[0.01]",
                                )}>
                                  <p className="text-foreground/80 leading-relaxed whitespace-pre-line">
                                    {content}
                                  </p>
                                </div>
                              </div>
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </motion.div>
                  );
                })
              ) : (
                <div className="flex flex-col items-center justify-center py-12 text-center">
                  <div className="w-12 h-12 rounded-xl bg-white/[0.03] border border-border flex items-center justify-center mb-3">
                    <Info size={20} className="text-muted" />
                  </div>
                  <p className="text-sm font-semibold text-foreground mb-1">Insufficient Data</p>
                  <p className="text-xs text-muted max-w-[300px]">
                    Not enough data available to generate a meaningful analysis for this chart.
                  </p>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="shrink-0 px-6 py-4 border-t border-border/50 flex items-center justify-between">
              <div className="flex items-center gap-2 text-[10px] text-muted">
                <Activity size={10} />
                <span>Based on actual chart and portfolio data</span>
              </div>
              <button
                onClick={onClose}
                className="px-4 py-1.5 text-[11px] font-semibold bg-primary/10 text-primary border border-primary/20 rounded-lg hover:bg-primary/20 transition-all"
              >
                Got it
              </button>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
