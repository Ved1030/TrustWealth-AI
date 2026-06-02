"use client";

import { useState, useMemo } from "react";
import { motion } from "framer-motion";
import { Info } from "lucide-react";
import { clsx } from "clsx";
import { ChartInsightModal } from "./ChartInsightModal";
import {
  generateChartExplanation,
  buildPortfolioContext,
  buildChartMetadata,
  type ChartType,
  type ChartExplanation,
  type ChartMetadata,
  type PortfolioContext,
} from "@/services/chartExplanation";

// ═══════════════════════════════════════════
// TYPES
// ═══════════════════════════════════════════

export interface ChartCardConfig {
  chartId: string;
  chartType: ChartType;
  title: string;
  symbol?: string;
  metricName?: string;
  currentValue?: number;
  previousValue?: number;
  minValue?: number;
  maxValue?: number;
  targetValue?: number;
  totalValue?: number;
  dataPoints?: number;
  labels?: string[];
  values?: number[];
  colors?: string[];
  percentages?: number[];
  series?: { name: string; values: number[]; color?: string }[];
  heatRows?: { label: string; cells: { label: string; value: number }[] }[];
}

export interface ChartCardPortfolio {
  holdings?: { symbol: string; company_name?: string; sector?: string; weight: number; current_value?: number; profit_loss?: number }[];
  riskReport?: { risk_score?: number; health_score?: number; diversification_score?: number; crash_survival_score?: number; goal_readiness_score?: number; financial_freedom_score?: number; portfolio_grade?: string } | null;
  trustReport?: { trust_score?: number } | null;
  goals?: any | null;
}

interface ChartCardProps {
  config: ChartCardConfig;
  portfolio?: ChartCardPortfolio;
  useAI?: boolean;
  children?: React.ReactNode;
  className?: string;
  /** Motion animation delay (pass through) */
  delay?: number;
  /** Whether to hide the Learn button (e.g., for empty/loading states) */
  hideLearn?: boolean;
}

// ═══════════════════════════════════════════
// COMPONENT
// ═══════════════════════════════════════════

export function ChartCard({
  config,
  portfolio,
  useAI = false,
  children,
  className,
  delay = 0,
  hideLearn = false,
}: ChartCardProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [explanation, setExplanation] = useState<ChartExplanation | null>(null);
  const [loading, setLoading] = useState(false);

  const metadata: ChartMetadata = useMemo(() =>
    buildChartMetadata({
      title: config.title,
      type: config.chartType,
      symbol: config.symbol,
      metricName: config.metricName,
      currentValue: config.currentValue,
      previousValue: config.previousValue,
      minValue: config.minValue,
      maxValue: config.maxValue,
      targetValue: config.targetValue,
      totalValue: config.totalValue,
      dataPoints: config.dataPoints,
      labels: config.labels,
      values: config.values,
      colors: config.colors,
      percentages: config.percentages,
      series: config.series,
      heatRows: config.heatRows,
    }),
    [config]
  );

  const portfolioCtx: PortfolioContext = useMemo(() =>
    buildPortfolioContext(
      portfolio?.holdings,
      portfolio?.riskReport,
      portfolio?.trustReport,
      portfolio?.goals,
    ),
    [portfolio]
  );

  const handleOpen = async () => {
    setModalOpen(true);
    setLoading(true);

    if (useAI) {
      try {
        const { generateAIChartExplanation } = await import("@/services/chartExplanation");
        const aiResult = await generateAIChartExplanation(metadata, portfolioCtx);
        if (aiResult) {
          setExplanation(aiResult);
          setLoading(false);
          return;
        }
      } catch {
        // fall through to deterministic
      }
    }

    const detResult = generateChartExplanation(metadata, portfolioCtx);
    setExplanation(detResult);
    setLoading(false);
  };

  // Use a plain div wrapper (no extra Card) so it works with existing chart cards
  return (
    <>
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay }}
        className={clsx("relative group/chart", className)}
      >
        {/* Learn Button — top-right overlay */}
        {!hideLearn && (
          <button
            onClick={handleOpen}
            className={clsx(
              "absolute top-2 right-2 z-10",
              "flex items-center gap-1 px-2 py-1",
              "text-[10px] font-semibold",
              "rounded-lg border border-border/40",
              "bg-white/[0.04] hover:bg-primary/10",
              "text-muted hover:text-primary",
              "hover:border-primary/30",
              "opacity-0 group-hover/chart:opacity-100",
              "transition-all duration-200",
              "shadow-sm backdrop-blur-sm",
            )}
            title="Learn about this chart"
          >
            <Info size={10} />
            Learn
          </button>
        )}

        {children}
      </motion.div>

      <ChartInsightModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        explanation={explanation}
        chart={metadata}
        loading={loading}
      />
    </>
  );
}
