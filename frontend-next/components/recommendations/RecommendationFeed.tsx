"use client";

import { motion } from "framer-motion";
import { LayoutList, Lightbulb } from "lucide-react";
import RecommendationCard from "./RecommendationCard";
import type { SignalItem } from "@/services/recommendations";

interface RecommendationFeedProps {
  items: SignalItem[];
  loading?: boolean;
  onAnalyze?: (symbol: string) => void;
  onCompare?: (symbol: string) => void;
}

export default function RecommendationFeed({
  items,
  loading,
  onAnalyze,
  onCompare,
}: RecommendationFeedProps) {
  if (loading) {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {Array.from({ length: 6 }).map((_, i) => (
          <div
            key={i}
            className="h-64 rounded-xl bg-card border border-border/50 animate-pulse"
          />
        ))}
      </div>
    );
  }

  if (!items.length) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-center">
        <Lightbulb size={32} className="text-muted mb-3" />
        <p className="text-sm font-semibold text-muted-foreground">
          No recommendations match your filters
        </p>
        <p className="text-xs text-muted mt-1">Try adjusting the filter criteria above</p>
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center gap-2 mb-4">
        <LayoutList size={13} className="text-primary" />
        <span className="text-xs font-bold text-foreground">AI Recommendation Feed</span>
        <span className="text-[10px] font-semibold text-muted-foreground bg-white/5 px-2 py-0.5 rounded-full">
          {items.length} opportunities
        </span>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {items.map((item, i) => (
          <RecommendationCard
            key={`${item.symbol}-${i}`}
            item={item}
            index={i}
            onAnalyze={onAnalyze}
            onCompare={onCompare}
          />
        ))}
      </div>
    </div>
  );
}
