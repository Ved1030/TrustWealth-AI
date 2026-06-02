"use client";

import { useMemo, memo } from "react";
import { TrendingUp, TrendingDown, Minus } from "lucide-react";
import { clsx } from "clsx";
import { useRealtimeTicker } from "@/hooks/useRealtimeTicker";
import type { MarketTickerItem } from "@/services/market";

const TickerItem = memo(function TickerItem({ item }: { item: MarketTickerItem }) {
  const isUp = item.change >= 0;
  const isDown = item.change < 0;
  const isCrypto = item.symbol === "BTC" || item.symbol === "ETH";
  const isIndex = item.symbol === "NIFTY 50" || item.symbol === "SENSEX" || item.symbol === "BANKNIFTY";

  return (
    <div
      className={clsx(
        "flex items-center gap-2 whitespace-nowrap px-2 py-1 rounded-lg transition-all duration-300",
        isUp && "hover:bg-success/5",
        isDown && "hover:bg-danger/5",
      )}
    >
      <span className={clsx(
        "text-[11px] font-bold tracking-tight",
        isIndex && "text-primary",
        isCrypto && "text-warning",
        !isIndex && !isCrypto && "text-foreground",
      )}>
        {item.symbol}
      </span>
      <span className="text-[11px] font-mono text-foreground/90 font-semibold tabular-nums">
        {item.price >= 10000
          ? `${(item.price / 1000).toFixed(1)}K`
          : item.price.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
      </span>
      <span className={clsx(
        "flex items-center gap-0.5 text-[10px] font-semibold font-mono transition-colors duration-300 tabular-nums",
        isUp && "text-success",
        isDown && "text-danger",
        !isUp && !isDown && "text-muted",
      )}>
        {isUp ? (
          <TrendingUp size={10} className="shrink-0" />
        ) : isDown ? (
          <TrendingDown size={10} className="shrink-0" />
        ) : (
          <Minus size={10} className="shrink-0" />
        )}
        {Math.abs(item.change_percent).toFixed(2)}%
      </span>
      <span className="text-border/30 text-[8px] mx-0.5 select-none">|</span>
    </div>
  );
});

export const MarketTickerBar = memo(function MarketTickerBar() {
  const { items, loading } = useRealtimeTicker(15000);

  const tickerItems = useMemo(() => {
    if (!items.length) return [];
    return [...items, ...items, ...items];
  }, [items]);

  if (loading || !items.length) {
    return (
      <div className="h-10 border-b border-border bg-deep/80 overflow-hidden flex items-center px-4">
        <div className="flex gap-6">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="flex items-center gap-2">
              <div className="h-3 w-12 bg-border/50 rounded animate-pulse" />
              <div className="h-3 w-16 bg-border/50 rounded animate-pulse" />
              <div className="h-3 w-10 bg-border/50 rounded animate-pulse" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="h-10 border-b border-border bg-deep/80 overflow-hidden relative group">
      <div className="absolute inset-0 bg-gradient-to-r from-deep via-transparent to-deep z-10 pointer-events-none" />
      <div className="flex items-center h-full">
        <div
          className="flex items-center gap-6 px-4 animate-ticker group-hover:[animation-play-state:paused]"
          style={{ animationDuration: "75s" }}
        >
          {tickerItems.map((item, i) => (
            <TickerItem key={`${item.symbol}-${i}`} item={item} />
          ))}
        </div>
      </div>
    </div>
  );
});
