"use client";

import { useMemo } from "react";
import {
  GitCompare, ArrowRight,
} from "lucide-react";
import CompareSelector from "./CompareSelector";
import ComparisonRadar from "./ComparisonRadar";
import ComparisonMetrics from "./ComparisonMetrics";
import RecommendationAccuracy from "./RecommendationAccuracy";
import type { SignalItem } from "@/services/recommendations";

interface AccuracyData {
  accuracy: number;
  successful_predictions: number;
  total_calls: number;
  failed_calls: number;
  average_return: number;
  accuracy_30d: number;
  accuracy_90d: number;
  trend: string;
  strongest_category: string;
  best_performing_sector: string;
  worst_performing_sector: string;
}

interface CompareOpportunitiesProps {
  symbolA: string;
  symbolB: string;
  dataA?: SignalItem | null;
  dataB?: SignalItem | null;
  allSymbols: SignalItem[];
  accuracy?: AccuracyData | null;
  loading?: boolean;
  onSwap?: () => void;
  onChangeA?: (s: string) => void;
  onChangeB?: (s: string) => void;
}

function computeMomentum(item: SignalItem): number {
  const base = item.price_change_percent;
  const recBonus = item.recommendation === "STRONG BUY" ? 30 : item.recommendation === "BUY" ? 15 : item.recommendation === "HOLD" ? 0 : -20;
  return Math.round(Math.min(100, Math.max(0, base * 5 + 50 + recBonus)));
}

function computeSafety(item: SignalItem): number {
  return Math.round(Math.min(100, Math.max(0, 100 - item.downside_risk * 2.5 + (item.risk_level === "Low" ? 20 : item.risk_level === "Medium" ? 0 : -20))));
}

export default function CompareOpportunities({
  symbolA,
  symbolB,
  dataA,
  dataB,
  allSymbols,
  accuracy,
  loading,
  onSwap,
  onChangeA,
  onChangeB,
}: CompareOpportunitiesProps) {
  const hasBoth = !!dataA && !!dataB;

  const radarLabels = ["Confidence", "AI Score", "Upside", "Safety", "Momentum", "Sentiment", "Growth", "Signal"];

  const radarMetrics = useMemo(() => {
    if (!dataA || !dataB) {
      return { metricsA: [0, 0, 0, 0, 0, 0, 0, 0], metricsB: [0, 0, 0, 0, 0, 0, 0, 0] };
    }
    return {
      metricsA: [
        dataA.confidence,
        dataA.ai_score,
        Math.min(100, Math.max(0, (dataA.upside_potential + 20) * 2.2)),
        computeSafety(dataA),
        computeMomentum(dataA),
        dataA.sentiment === "Bullish" ? 85 : dataA.sentiment === "Neutral" ? 50 : 20,
        dataA.upside_potential > 20 ? 90 : dataA.upside_potential > 10 ? 65 : 40,
        dataA.recommendation === "STRONG BUY" ? 95 : dataA.recommendation === "BUY" ? 75 : dataA.recommendation === "HOLD" ? 50 : 20,
      ],
      metricsB: [
        dataB.confidence,
        dataB.ai_score,
        Math.min(100, Math.max(0, (dataB.upside_potential + 20) * 2.2)),
        computeSafety(dataB),
        computeMomentum(dataB),
        dataB.sentiment === "Bullish" ? 85 : dataB.sentiment === "Neutral" ? 50 : 20,
        dataB.upside_potential > 20 ? 90 : dataB.upside_potential > 10 ? 65 : 40,
        dataB.recommendation === "STRONG BUY" ? 95 : dataB.recommendation === "BUY" ? 75 : dataB.recommendation === "HOLD" ? 50 : 20,
      ],
    };
  }, [dataA, dataB]);

  if (loading) {
    return (
      <div className="rounded-xl bg-card border border-border p-6 animate-pulse">
        <div className="grid grid-cols-[2fr_1fr] gap-5">
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="h-14 bg-white/5 rounded-xl" />
              <div className="h-14 bg-white/5 rounded-xl" />
            </div>
            <div className="h-[500px] bg-white/5 rounded-xl" />
          </div>
          <div className="space-y-4">
            <div className="h-[300px] bg-white/5 rounded-xl" />
            <div className="h-[300px] bg-white/5 rounded-xl" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-xl bg-card border border-border overflow-hidden">
      <div className="px-5 pt-4 pb-3 border-b border-border/50">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center">
              <GitCompare size={14} className="text-primary" />
            </div>
            <div>
              <span className="text-sm font-bold text-foreground">AI Stock Comparison Terminal</span>
              <span className="block text-[10px] text-muted-foreground mt-0.5">
                Compare AI-powered analytics across any two stocks
              </span>
            </div>
          </div>
          {onSwap && hasBoth && (
            <button
              onClick={onSwap}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary/10 border border-primary/20 text-[10px] font-semibold text-primary hover:bg-primary/20 transition-all"
            >
              <ArrowRight size={11} />
              Swap Stocks
            </button>
          )}
        </div>
      </div>

      <div className="px-5 pt-4 pb-2">
        <div className="grid grid-cols-[1fr_auto_1fr] gap-4 items-center max-w-2xl mx-auto">
          <CompareSelector
            label="Select stock A"
            value={symbolA}
            options={allSymbols}
            onSelect={(s) => onChangeA?.(s)}
            excludeSymbol={symbolB}
          />
          <div className="flex items-center justify-center">
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary/20 to-success/20 border border-border flex items-center justify-center">
              <span className="text-[11px] font-bold text-muted-foreground">VS</span>
            </div>
          </div>
          <CompareSelector
            label="Select stock B"
            value={symbolB}
            options={allSymbols}
            onSelect={(s) => onChangeB?.(s)}
            excludeSymbol={symbolA}
          />
        </div>
      </div>

      {hasBoth ? (
        <div className="px-5 pb-5">
          <div className="grid grid-cols-1 lg:grid-cols-[2fr_1fr] gap-5">
            <div className="min-w-0">
              <ComparisonRadar
                metricsA={radarMetrics.metricsA}
                metricsB={radarMetrics.metricsB}
                labels={radarLabels}
                symbolA={symbolA}
                symbolB={symbolB}
              />
            </div>

            <div className="space-y-4">
              <RecommendationAccuracy data={accuracy} loading={false} />

              <ComparisonMetrics
                dataA={dataA}
                dataB={dataB}
                symbolA={symbolA}
                symbolB={symbolB}
              />
            </div>
          </div>
        </div>
      ) : (
        <div className="py-16 text-center">
          <GitCompare size={36} className="text-muted mx-auto mb-3" />
          <p className="text-sm font-semibold text-muted-foreground">Select two stocks to compare</p>
          <p className="text-xs text-muted mt-1">Compare AI confidence, upside, risk, momentum, and more</p>
        </div>
      )}
    </div>
  );
}
