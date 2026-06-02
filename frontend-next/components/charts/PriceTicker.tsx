"use client";

import { useEffect, useRef } from "react";
import { motion } from "framer-motion";
import { TrendingUp, TrendingDown } from "lucide-react";
import { clsx } from "clsx";

interface PriceTickerProps {
  symbol: string;
  price: number;
  change: number;
  changePercent: string;
  isUp: boolean;
  flash?: "green" | "red" | "none";
  size?: "sm" | "lg";
}

function formatPrice(price: number): string {
  return `₹${Math.abs(price).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function PriceTicker({
  symbol,
  price,
  change,
  changePercent,
  isUp,
  flash = "none",
  size = "lg",
}: PriceTickerProps) {
  const prevPriceRef = useRef(price);

  useEffect(() => {
    prevPriceRef.current = price;
  }, [price]);

  return (
    <div className="flex items-center gap-3">
      <div>
        <div className="flex items-center gap-2">
          <span className={clsx(
            "font-bold tracking-tight",
            size === "lg" ? "text-2xl" : "text-lg"
          )}>
            {symbol}
          </span>
        </div>
        <motion.div
          className="flex items-center gap-2"
          animate={{
            opacity: [1, 0.6, 1],
          }}
          transition={{ duration: 0.3 }}
        >
          <motion.span
            key={price}
            initial={{ opacity: 0.5, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2 }}
            className={clsx(
              "font-mono font-bold tracking-tight transition-colors duration-300",
              size === "lg" ? "text-3xl" : "text-xl",
              flash === "green" && "text-success",
              flash === "red" && "text-danger",
              flash === "none" && "text-foreground"
            )}
          >
            {formatPrice(price)}
          </motion.span>
        </motion.div>
      </div>
      <div className={clsx(
        "flex flex-col items-center px-3 py-1.5 rounded-lg border",
        isUp
          ? "bg-success/10 border-success/20"
          : "bg-danger/10 border-danger/20"
      )}>
        <div className="flex items-center gap-1">
          {isUp ? (
            <TrendingUp size={size === "lg" ? 16 : 12} className="text-success" />
          ) : (
            <TrendingDown size={size === "lg" ? 16 : 12} className="text-danger" />
          )}
          <span className={clsx(
            "font-bold font-mono",
            size === "lg" ? "text-lg" : "text-sm",
            isUp ? "text-success" : "text-danger"
          )}>
            {isUp ? "+" : ""}{change.toFixed(2)}
          </span>
        </div>
        <span className={clsx(
          "font-mono font-semibold",
          size === "lg" ? "text-xs" : "text-[10px]",
          isUp ? "text-success" : "text-danger"
        )}>
          {isUp ? "+" : ""}{changePercent}%
        </span>
      </div>
    </div>
  );
}
