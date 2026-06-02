"use client";

import { motion } from "framer-motion";
import { TrendingUp, Shield, Zap, Activity, Sparkles, Eye, TrendingDown } from "lucide-react";
import { clsx } from "clsx";
import type { SignalItem } from "@/services/recommendations";
import MiniSparkline from "./MiniSparkline";

interface ConvictionPicksProps {
  highConviction: SignalItem[];
  safePicks: SignalItem[];
  aggressiveGrowth: SignalItem[];
  swingTrades: SignalItem[];
  loading?: boolean;
  onAnalyze?: (symbol: string) => void;
}

function recColor(rec: string): string {
  switch (rec) {
    case "STRONG BUY": return "text-emerald-400";
    case "BUY": return "text-success";
    case "HOLD": return "text-warning";
    case "SELL": return "text-danger";
    default: return "text-muted-foreground";
  }
}

function recBg(rec: string): string {
  switch (rec) {
    case "STRONG BUY": return "bg-emerald-500/10 border-emerald-500/20";
    case "BUY": return "bg-success/10 border-success/20";
    case "HOLD": return "bg-warning/10 border-warning/20";
    case "SELL": return "bg-danger/10 border-danger/20";
    default: return "bg-white/5 border-border";
  }
}

function ConvictionCard({
  item,
  color,
  onAnalyze,
}: {
  item: SignalItem;
  color: string;
  onAnalyze?: (symbol: string) => void;
}) {
  const isPositive = item.price_change_percent >= 0;

  return (
    <motion.div
      layout
      className="rounded-xl bg-card border border-border hover:border-border/80 transition-all overflow-hidden group"
    >
      <div className="p-3 space-y-2.5">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary/20 to-primary/5 border border-primary/10 flex items-center justify-center text-[10px] font-bold text-primary shrink-0">
              {item.symbol.charAt(0)}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-bold text-foreground truncate">{item.symbol}</span>
                <span className={clsx("text-[9px] font-bold px-1.5 py-0.5 rounded-md border", recBg(item.recommendation), recColor(item.recommendation))}>
                  {item.recommendation === "STRONG BUY" ? "S.BUY" : item.recommendation}
                </span>
              </div>
              <span className="text-[9px] text-muted-foreground truncate block">{item.company_name}</span>
            </div>
          </div>
          <MiniSparkline />
        </div>

        <div className="flex items-center justify-between">
          <div>
            <span className="text-sm font-bold text-foreground">₹{item.current_price}</span>
            <div className="flex items-center gap-1">
              <span className={clsx("text-[10px] font-semibold", isPositive ? "text-success" : "text-danger")}>
                {isPositive ? "+" : ""}{item.price_change_percent}%
              </span>
              {isPositive ? (
                <TrendingUp size={9} className="text-success" />
              ) : (
                <TrendingDown size={9} className="text-danger" />
              )}
            </div>
          </div>
          <div className="text-right">
            <span className={clsx("text-[10px] font-bold", recColor(item.recommendation))}>
              {item.confidence}%
            </span>
            <span className="block text-[9px] text-success">+{item.upside_potential}% upside</span>
          </div>
        </div>

        <div className="flex items-center gap-2 text-[9px]">
          <span className={clsx(
            "px-1.5 py-0.5 rounded-full font-medium",
            item.risk_level === "Low" ? "bg-success/10 text-success" :
            item.risk_level === "Medium" ? "bg-warning/10 text-warning" :
            "bg-danger/10 text-danger"
          )}>
            {item.risk_level}
          </span>
          <span className="text-muted-foreground">{item.sector}</span>
          <span className="text-muted-foreground">{item.time_horizon}</span>
        </div>

        <div className="relative h-1 bg-border/30 rounded-full overflow-hidden">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${item.confidence}%` }}
            transition={{ duration: 0.8, ease: "easeOut" }}
            className={clsx(
              "h-full rounded-full",
              item.recommendation === "STRONG BUY" ? "bg-emerald-400" :
              item.recommendation === "BUY" ? "bg-success" :
              item.recommendation === "HOLD" ? "bg-warning" : "bg-danger"
            )}
          />
        </div>

        <div className="flex gap-1.5 flex-wrap">
          {item.signals.slice(0, 3).map((s) => (
            <span key={s} className="text-[8px] font-medium text-primary bg-primary/5 px-1.5 py-0.5 rounded-full border border-primary/10">
              {s}
            </span>
          ))}
        </div>

        {onAnalyze && (
          <button
            onClick={() => onAnalyze(item.symbol)}
            className="w-full flex items-center justify-center gap-1 py-1.5 rounded-lg bg-white/5 border border-border text-[10px] font-semibold text-muted-foreground hover:text-foreground hover:bg-white/10 transition-all opacity-0 group-hover:opacity-100"
          >
            <Eye size={11} />
            Analyze
          </button>
        )}
      </div>
    </motion.div>
  );
}

function SectionGrid({
  title,
  description,
  items,
  icon: Icon,
  color,
  borderColor,
  onAnalyze,
}: {
  title: string;
  description: string;
  items: SignalItem[];
  icon: React.ElementType;
  color: string;
  borderColor: string;
  onAnalyze?: (symbol: string) => void;
}) {
  return (
    <div className="space-y-2.5">
      <div className="flex items-center gap-2 px-1">
        <Icon size={13} className={color} />
        <span className="text-xs font-bold text-foreground">{title}</span>
        <span className="text-[10px] font-semibold text-muted-foreground ml-auto">{items.length} picks</span>
      </div>
      {items.length === 0 ? (
        <div className="rounded-xl bg-card border border-dashed border-border/50 p-4 text-center">
          <p className="text-[11px] text-muted-foreground">No {title.toLowerCase()} opportunities right now</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {items.map((item, i) => (
            <ConvictionCard key={`${item.symbol}-${i}`} item={item} color={color} onAnalyze={onAnalyze} />
          ))}
        </div>
      )}
    </div>
  );
}

export default function ConvictionPicks({
  highConviction,
  safePicks,
  aggressiveGrowth,
  swingTrades,
  loading,
  onAnalyze,
}: ConvictionPicksProps) {
  if (loading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="h-36 rounded-xl bg-card border border-border/50 animate-pulse" />
        ))}
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center gap-2 mb-3">
        <Sparkles size={14} className="text-primary" />
        <span className="text-sm font-bold text-foreground">AI Conviction Picks</span>
      </div>
      <div className="space-y-5">
        <SectionGrid
          title="High Conviction"
          description="Strongest AI opportunities"
          items={highConviction}
          icon={TrendingUp}
          color="text-emerald-400"
          borderColor="border-emerald-500/30"
          onAnalyze={onAnalyze}
        />
        <SectionGrid
          title="Safe Picks"
          description="Low-risk stable upside"
          items={safePicks}
          icon={Shield}
          color="text-success"
          borderColor="border-success/30"
          onAnalyze={onAnalyze}
        />
        <SectionGrid
          title="Aggressive Growth"
          description="High-risk high-reward"
          items={aggressiveGrowth}
          icon={Zap}
          color="text-warning"
          borderColor="border-warning/30"
          onAnalyze={onAnalyze}
        />
        <SectionGrid
          title="Swing Trades"
          description="Short-term momentum"
          items={swingTrades}
          icon={Activity}
          color="text-primary"
          borderColor="border-primary/30"
          onAnalyze={onAnalyze}
        />
      </div>
    </div>
  );
}
