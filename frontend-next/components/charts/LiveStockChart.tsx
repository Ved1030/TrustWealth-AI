"use client";

import { useMemo, useState } from "react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
  Line,
  ComposedChart,
} from "recharts";
import { motion, AnimatePresence } from "framer-motion";
import { RefreshCw, Activity, BarChart3, TrendingUp } from "lucide-react";
import { clsx } from "clsx";
import { PriceTicker } from "./PriceTicker";
import { MarketStatusBadge } from "./MarketStatusBadge";
import { TimeframeSelector } from "./TimeframeSelector";
import { Card, CardContent } from "@/components/ui/Card";
import { useLiveStockData } from "@/hooks/useLiveStockData";
import { useRealtimePrice } from "@/hooks/useRealtimePrice";
import type { ChartRange, StockHistory } from "@/types/stock";

interface LiveStockChartProps {
  symbol: string;
  onSymbolChange?: (symbol: string) => void;
  height?: number;
  pollInterval?: number;
}

const RANGES: ChartRange[] = ["1D", "1W", "1M", "3M", "1Y", "ALL"];

const MARKET_OPEN_HOUR = 9;
const MARKET_CLOSE_HOUR = 15;
const MARKET_CLOSE_MINUTE = 30;

function isMarketOpen(): boolean {
  const now = new Date();
  const hour = now.getHours();
  const minutes = now.getMinutes();
  const day = now.getDay();
  if (day === 0 || day === 6) return false;
  if (hour < MARKET_OPEN_HOUR || hour > MARKET_CLOSE_HOUR) return false;
  if (hour === MARKET_CLOSE_HOUR && minutes > MARKET_CLOSE_MINUTE) return false;
  return true;
}

function formatAxisDate(val: string, range: ChartRange): string {
  const d = new Date(val);
  switch (range) {
    case "1D":
      return d.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: false });
    case "1W":
    case "1M":
      return `${d.getDate()}/${d.getMonth() + 1}`;
    case "3M":
    case "1Y":
    case "ALL":
      return `${d.getMonth() + 1}/${d.getFullYear().toString().slice(-2)}`;
    default:
      return `${d.getDate()}/${d.getMonth() + 1}`;
  }
}

function formatYAxis(val: number): string {
  if (val >= 10000) return `₹${(val / 1000).toFixed(0)}K`;
  if (val >= 1000) return `₹${(val / 1000).toFixed(1)}K`;
  return `₹${val.toFixed(0)}`;
}

function CustomTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  const val = payload[0].value;
  const prevVal = payload[0]?.payload?.prevPrice ?? val;
  const change = val - prevVal;
  const isUp = change >= 0;

  return (
    <div className="bg-card/95 backdrop-blur-xl border border-border rounded-xl px-4 py-3 shadow-2xl shadow-black/50 min-w-[140px]">
      <p className="text-[10px] font-medium text-muted mb-1.5 font-mono">
        {new Date(label).toLocaleString("en-IN", {
          hour: "2-digit",
          minute: "2-digit",
          day: "2-digit",
          month: "short",
        })}
      </p>
      <p className="text-sm font-bold text-foreground font-mono tracking-tight">
        ₹{Number(val).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
      </p>
      <div className={clsx(
        "flex items-center gap-1 mt-0.5",
        isUp ? "text-success" : "text-danger"
      )}>
        {isUp ? <TrendingUp size={10} /> : <TrendingDown size={10} />}
        <span className="text-[11px] font-semibold font-mono">
          {isUp ? "+" : ""}{change.toFixed(2)}
        </span>
      </div>
    </div>
  );
}

function TrendingDown({ size, className }: { size: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <polyline points="23 18 13.5 8.5 8.5 13.5 1 6" />
      <polyline points="17 18 23 18 23 12" />
    </svg>
  );
}

export function LiveStockChart({
  symbol,
  height = 350,
  pollInterval = 8000,
}: LiveStockChartProps) {
  const live = useLiveStockData(symbol, pollInterval);
  const marketLive = isMarketOpen();
  const [showVolume, setShowVolume] = useState(false);

  const realtime = useRealtimePrice(
    live.currentPrice,
    marketLive && !live.loading && live.filtered.length > 0,
    2500
  );

  const chartData: (StockHistory & { prevPrice?: number })[] = useMemo(() => {
    if (!live.filtered.length) return [];
    return live.filtered.map((point, i) => ({
      ...point,
      prevPrice: i > 0 ? live.filtered[i - 1].price : point.price,
    }));
  }, [live.filtered]);

  const startPrice = chartData[0]?.price ?? 0;
  const gradientId = `liveChartGradient-${symbol.replace(/\s/g, "")}`;
  const gradientStroke = live.isUp ? "var(--success)" : "var(--danger)";

  if (live.loading && !chartData.length) {
    return (
      <Card>
        <CardContent>
          <div className="space-y-4 p-2">
            <div className="flex items-center justify-between">
              <div className="space-y-2">
                <div className="h-5 w-20 bg-border rounded animate-pulse" />
                <div className="h-8 w-36 bg-border rounded animate-pulse" />
              </div>
              <div className="h-8 w-40 bg-border rounded animate-pulse" />
            </div>
            <div className="h-[350px] bg-border/30 rounded-xl animate-pulse flex items-center justify-center">
              <div className="flex items-center gap-2 text-muted">
                <RefreshCw size={16} className="animate-spin" />
                <span className="text-sm font-medium">Loading market data...</span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!chartData.length && !live.loading) {
    return (
      <Card>
        <CardContent>
          <div className="flex flex-col items-center justify-center h-[400px] text-center">
            <div className="w-14 h-14 rounded-2xl bg-muted/10 border border-border flex items-center justify-center mb-4">
              <BarChart3 size={24} className="text-muted" />
            </div>
            <p className="text-sm font-semibold text-foreground mb-1">No Chart Data</p>
            <p className="text-xs text-muted-foreground max-w-[200px]">
              Market data for {symbol} is currently unavailable. Try a different symbol.
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardContent className="p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <PriceTicker
            symbol={symbol}
            price={realtime.displayPrice}
            change={realtime.change}
            changePercent={live.changePercent}
            isUp={live.isUp}
            flash={realtime.flash}
          />

          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1.5 px-2 py-1 rounded-lg bg-white/[0.02] border border-border">
              <Activity size={12} className="text-muted" />
              <span className="text-[10px] font-mono text-muted">
                H:{formatYAxis(live.realtime?.high ?? 0)}
              </span>
              <span className="text-[10px] text-muted mx-0.5">|</span>
              <span className="text-[10px] font-mono text-muted">
                L:{formatYAxis(live.realtime?.low ?? 0)}
              </span>
            </div>
            <MarketStatusBadge isLive={marketLive} symbol={symbol} />
            <button
              onClick={() => live.refetch()}
              className="flex items-center justify-center w-8 h-8 rounded-lg hover:bg-white/5 text-muted hover:text-foreground transition-all"
            >
              <RefreshCw size={14} />
            </button>
          </div>
        </div>

        <div className="relative" style={{ height }}>
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={chartData}
              margin={{ top: 5, right: 8, left: -20, bottom: 5 }}
            >
              <defs>
                <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={gradientStroke} stopOpacity={0.2} />
                  <stop offset="100%" stopColor={gradientStroke} stopOpacity={0} />
                </linearGradient>
                <filter id="glow">
                  <feGaussianBlur stdDeviation="2" result="coloredBlur" />
                  <feMerge>
                    <feMergeNode in="coloredBlur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="var(--border)"
                vertical={false}
              />
              <XAxis
                dataKey="date"
                stroke="var(--secondary)"
                tick={{ fill: "var(--muted)", fontSize: 10, fontFamily: "inherit" }}
                tickLine={false}
                axisLine={false}
                minTickGap={50}
                tickFormatter={(val) => formatAxisDate(val, live.range)}
              />
              <YAxis
                stroke="var(--secondary)"
                tick={{ fill: "var(--muted)", fontSize: 10, fontFamily: "inherit" }}
                tickLine={false}
                axisLine={false}
                domain={["auto", "auto"]}
                tickFormatter={formatYAxis}
                width={55}
              />
              <Tooltip content={<CustomTooltip />} />
              <ReferenceLine
                y={startPrice}
                stroke="var(--muted)"
                strokeDasharray="4 4"
                strokeOpacity={0.3}
                label={{
                  value: `Open ${formatYAxis(startPrice)}`,
                  fill: "var(--muted)",
                  fontSize: 10,
                  position: "insideBottomRight",
                }}
              />
              <AnimatePresence>
                <Area
                  type="monotone"
                  dataKey="price"
                  stroke={gradientStroke}
                  strokeWidth={2}
                  fill={`url(#${gradientId})`}
                  animationDuration={500}
                  animationEasing="ease-out"
                  filter="url(#glow)"
                  dot={false}
                  activeDot={{
                    r: 4,
                    fill: gradientStroke,
                    stroke: "var(--card)",
                    strokeWidth: 2,
                  }}
                />
              </AnimatePresence>
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <div className="flex items-center justify-between mt-4 pt-3 border-t border-border">
          <TimeframeSelector
            ranges={RANGES}
            selected={live.range}
            onChange={live.setRange}
          />

          <div className="flex items-center gap-3">
            <button
              onClick={() => setShowVolume(!showVolume)}
              className={clsx(
                "flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[10px] font-semibold border transition-all",
                showVolume
                  ? "bg-primary/10 border-primary/20 text-primary"
                  : "bg-transparent border-border text-muted hover:text-foreground"
              )}
            >
              <BarChart3 size={12} />
              Volume
            </button>

            <div className="flex items-center gap-1.5 text-[10px] text-muted font-mono">
              <div className="w-1.5 h-1.5 rounded-full bg-success animate-pulse" />
              <span>
                {pollInterval / 1000}s
              </span>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
