"use client";

import { clsx } from "clsx";
import { motion } from "framer-motion";

interface MarketStatusBadgeProps {
  isLive: boolean;
  symbol?: string;
  className?: string;
}

export function MarketStatusBadge({ isLive, symbol, className }: MarketStatusBadgeProps) {
  return (
    <div
      className={clsx(
        "flex items-center gap-2 px-3 py-1.5 rounded-lg border",
        isLive
          ? "bg-success/5 border-success/20"
          : "bg-muted/5 border-border",
        className
      )}
    >
      <div className="relative flex items-center justify-center w-2 h-2">
        {isLive && (
          <motion.div
            className="absolute inset-0 rounded-full bg-success"
            animate={{ scale: [1, 1.8, 1], opacity: [0.4, 0, 0.4] }}
            transition={{ duration: 2, repeat: Infinity, ease: "easeOut" }}
          />
        )}
        <div
          className={clsx(
            "w-1.5 h-1.5 rounded-full",
            isLive ? "bg-success" : "bg-muted"
          )}
        />
      </div>
      <span
        className={clsx(
          "text-[10px] font-semibold tracking-wider uppercase font-mono",
          isLive ? "text-success" : "text-muted-foreground"
        )}
      >
        {isLive ? `${symbol ? `${symbol} ` : ""}LIVE` : "CLOSED"}
      </span>
    </div>
  );
}
