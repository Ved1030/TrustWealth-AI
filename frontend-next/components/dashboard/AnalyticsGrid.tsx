"use client";

import { MetricCard } from "@/components/ui/MetricCard";
import { MetricCardSkeleton } from "@/components/ui/LoadingSkeleton";
import {
  Shield,
  AlertTriangle,
  TrendingDown,
  Activity,
  BarChart3,
  BrainCircuit,
} from "lucide-react";

interface AnalyticsData {
  trustScore: number;
  riskScore: number;
  crashProbability: number;
  healthScore: number;
  sentimentScore: number;
  marketRegime: string;
}

interface AnalyticsGridProps {
  data?: AnalyticsData;
  loading?: boolean;
}

function getRegimeColor(regime: string): string {
  switch (regime?.toUpperCase()) {
    case "BULL": return "var(--success)";
    case "BEAR": return "var(--danger)";
    case "CRASH": return "var(--danger)";
    case "SIDEWAYS": return "var(--warning)";
    default: return "var(--muted-foreground)";
  }
}

function getRegimeEmoji(regime: string): string {
  switch (regime?.toUpperCase()) {
    case "BULL": return "BULL";
    case "BEAR": return "BEAR";
    case "CRASH": return "CRASH";
    case "SIDEWAYS": return "SIDE";
    default: return "----";
  }
}

const getMarketRegimeTrend = (regime: string): "up" | "down" | "neutral" => {
  switch (regime?.toUpperCase()) {
    case "BULL": return "up";
    case "BEAR": return "down";
    case "CRASH": return "down";
    default: return "neutral";
  }
};

export function AnalyticsGrid({ data, loading }: AnalyticsGridProps) {
  if (loading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        {Array.from({ length: 6 }).map((_, i) => (
          <MetricCardSkeleton key={i} />
        ))}
      </div>
    );
  }

  if (!data) return null;

  const metrics: Array<{
    title: string;
    value: string;
    subtitle: string;
    trend: "up" | "down" | "neutral";
    trendValue?: string;
    color: string;
    icon: any;
    progress?: number;
  }> = [
    {
      title: "Trust Score",
      value: `${data.trustScore}%`,
      subtitle: "AI confidence metric",
      trend: data.trustScore >= 60 ? "up" as const : "neutral" as const,
      color: "var(--primary)",
      icon: Shield,
      progress: data.trustScore,
    },
    {
      title: "Risk Score",
      value: `${data.riskScore}/100`,
      subtitle: "Volatility & VaR based",
      trend: data.riskScore <= 40 ? "up" as const : data.riskScore <= 70 ? "neutral" as const : "down" as const,
      trendValue: data.riskScore <= 40 ? "Low" : data.riskScore <= 70 ? "Med" : "High",
      color: data.riskScore <= 40 ? "var(--success)" : data.riskScore <= 70 ? "var(--warning)" : "var(--danger)",
      icon: AlertTriangle,
      progress: data.riskScore,
    },
    {
      title: "Crash Prob.",
      value: `${data.crashProbability}%`,
      subtitle: "7-day forecast",
      trend: data.crashProbability <= 30 ? "up" as const : "down" as const,
      trendValue: data.crashProbability <= 30 ? "Low" : "High",
      color: data.crashProbability <= 30 ? "var(--success)" : "var(--danger)",
      icon: TrendingDown,
      progress: data.crashProbability,
    },
    {
      title: "Health Score",
      value: `${data.healthScore}/100`,
      subtitle: "Overall stability",
      trend: data.healthScore >= 60 ? "up" as const : "down" as const,
      color: "var(--success)",
      icon: Activity,
      progress: data.healthScore,
    },
    {
      title: "Sentiment",
      value: `${(data.sentimentScore * 100).toFixed(0)}%`,
      subtitle: "News & social analysis",
      trend: data.sentimentScore >= 0.1 ? "up" as const : data.sentimentScore <= -0.1 ? "down" as const : "neutral" as const,
      color: data.sentimentScore >= 0.1 ? "var(--success)" : data.sentimentScore <= -0.1 ? "var(--danger)" : "var(--warning)",
      icon: BarChart3,
      progress: Math.abs(data.sentimentScore * 100),
    },
    {
      title: "Market Regime",
      value: getRegimeEmoji(data.marketRegime),
      subtitle: data.marketRegime || "Analyzing...",
      trend: getMarketRegimeTrend(data.marketRegime),
      color: getRegimeColor(data.marketRegime),
      icon: BrainCircuit,
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
      {metrics.map((m, i) => (
        <MetricCard
          key={`${m.title}-${i}`}
          title={m.title}
          value={m.value}
          subtitle={m.subtitle}
          trend={m.trend}
          trendValue={m.trendValue}
          color={m.color}
          icon={m.icon}
          progress={m.progress}
        />
      ))}
    </div>
  );
}

export default AnalyticsGrid;
