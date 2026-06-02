"use client";

import { useRef } from "react";
import { motion } from "framer-motion";
import { History, ChevronLeft, ChevronRight, TrendingUp, TrendingDown } from "lucide-react";
import { clsx } from "clsx";
import type { SignalItem } from "@/services/recommendations";

interface RecommendationTimelineProps {
  items: SignalItem[];
  loading?: boolean;
  limit?: number;
}

const recStyles: Record<string, { label: string; color: string; bg: string; border: string; glow: string }> = {
  "STRONG BUY": {
    label: "S.BUY",
    color: "text-emerald-400",
    bg: "bg-emerald-500/15",
    border: "border-emerald-500/30",
    glow: "shadow-[0_0_12px_rgba(52,211,153,0.15)]",
  },
  BUY: {
    label: "BUY",
    color: "text-success",
    bg: "bg-success/15",
    border: "border-success/30",
    glow: "shadow-[0_0_12px_rgba(34,197,94,0.15)]",
  },
  HOLD: {
    label: "HOLD",
    color: "text-warning",
    bg: "bg-warning/15",
    border: "border-warning/30",
    glow: "shadow-[0_0_12px_rgba(234,179,8,0.15)]",
  },
  SELL: {
    label: "SELL",
    color: "text-danger",
    bg: "bg-danger/15",
    border: "border-danger/30",
    glow: "shadow-[0_0_12px_rgba(239,68,68,0.15)]",
  },
};

function TimelineNode({
  rec,
  date,
  isFirst,
  isLast,
  isCurrent,
}: {
  rec: string;
  date: string;
  isFirst: boolean;
  isLast: boolean;
  isCurrent: boolean;
}) {
  const style = recStyles[rec] || recStyles.HOLD;
  const displayDate = date.slice(2); // "YY-MM-DD"

  return (
    <div className="flex items-stretch gap-3">
      <div className="flex flex-col items-center">
        <div
          className={clsx(
            "w-[10px] h-[10px] rounded-full border-2 shrink-0 z-10",
            style.border,
            isCurrent ? style.bg : "bg-card"
          )}
        />
        {!isLast && <div className="w-px flex-1 bg-border/40 min-h-[24px]" />}
      </div>
      <div className={clsx("pb-3", isLast && "pb-0")}>
        <div
          className={clsx(
            "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-bold tracking-wide",
            style.bg,
            style.border,
            style.color,
            isCurrent && style.glow
          )}
        >
          {style.label}
          {isCurrent && <span className="text-[8px] font-normal opacity-70 ml-0.5">CURRENT</span>}
        </div>
        <span className="block text-[9px] text-muted-foreground mt-0.5 font-medium">
          {displayDate}
        </span>
      </div>
    </div>
  );
}

function TimelineCard({ item }: { item: SignalItem }) {
  const history = item.recommendation_history || [];
  if (history.length < 2) return null;

  const currentRec = item.recommendation;
  const currentStyle = recStyles[currentRec] || recStyles.HOLD;

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-xl bg-card border border-border p-4 hover:border-border/80 transition-all"
    >
      <div className="flex items-center gap-3 mb-4">
        <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-primary/20 to-primary/5 border border-primary/10 flex items-center justify-center text-[11px] font-bold text-primary shrink-0">
          {item.symbol.charAt(0)}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-sm font-bold text-foreground">{item.symbol}</span>
            <span
              className={clsx(
                "px-2 py-0.5 rounded-md border text-[10px] font-bold",
                currentStyle.bg,
                currentStyle.border,
                currentStyle.color,
                currentStyle.glow
              )}
            >
              {currentRec === "STRONG BUY" ? "S.BUY" : currentRec}
            </span>
          </div>
          <span className="text-[10px] text-muted-foreground">{item.company_name} · {item.sector}</span>
        </div>
        <div className="text-right">
          <span className="text-xs font-bold text-foreground">{item.confidence}%</span>
          <span className="block text-[9px] text-muted-foreground">confidence</span>
        </div>
      </div>

      <div className="relative pl-1">
        {history.map((h: { date: string; recommendation: string }, i: number) => (
          <TimelineNode
            key={i}
            rec={h.recommendation}
            date={h.date}
            isFirst={i === 0}
            isLast={i === history.length - 1}
            isCurrent={i === history.length - 1}
          />
        ))}
      </div>
    </motion.div>
  );
}

export default function RecommendationTimeline({
  items,
  loading,
  limit = 12,
}: RecommendationTimelineProps) {
  const scrollRef = useRef<HTMLDivElement>(null);

  const display = items
    .filter((i) => (i.recommendation_history?.length || 0) >= 2)
    .slice(0, limit);

  const scroll = (dir: "left" | "right") => {
    if (scrollRef.current) {
      scrollRef.current.scrollBy({ left: dir === "left" ? -320 : 320, behavior: "smooth" });
    }
  };

  if (loading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="h-52 rounded-xl bg-card border border-border/50 animate-pulse" />
        ))}
      </div>
    );
  }

  if (!display.length) return null;

  return (
    <div>
      <div className="flex items-center gap-2 mb-3">
        <History size={14} className="text-primary" />
        <span className="text-sm font-bold text-foreground">Recommendation Timeline</span>
        <span className="text-[10px] text-muted-foreground hidden sm:inline">
          AI recommendation evolution across time
        </span>
        <div className="flex items-center gap-1 ml-auto">
          <button
            onClick={() => scroll("left")}
            className="w-6 h-6 rounded-lg bg-white/5 border border-border flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors"
          >
            <ChevronLeft size={11} />
          </button>
          <button
            onClick={() => scroll("right")}
            className="w-6 h-6 rounded-lg bg-white/5 border border-border flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors"
          >
            <ChevronRight size={11} />
          </button>
        </div>
      </div>
      <div
        ref={scrollRef}
        className="flex gap-3 overflow-x-auto pb-2 scrollbar-thin snap-x snap-mandatory -mx-1 px-1"
        style={{ scrollbarWidth: "thin" }}
      >
        {display.map((item, i) => (
          <div key={`${item.symbol}-${i}`} className="min-w-[300px] sm:min-w-[340px] snap-start">
            <TimelineCard item={item} />
          </div>
        ))}
      </div>
    </div>
  );
}
