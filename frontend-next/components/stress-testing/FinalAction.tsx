"use client";

import { motion } from "framer-motion";
import { Shield, TrendingDown, Siren, Ban } from "lucide-react";
import type { FinalAction as FinalActionType } from "@/types/stress-test";

interface Props {
  data: FinalActionType | null;
  loading?: boolean;
}

const actionIcons: Record<string, React.ReactNode> = {
  'SAFE': <Shield className="w-8 h-8" />,
  'DEFEND': <Shield className="w-8 h-8" />,
  'REDUCE RISK': <TrendingDown className="w-8 h-8" />,
  'HEDGE NOW': <Ban className="w-8 h-8" />,
  'HIGH ALERT': <Siren className="w-8 h-8" />,
};

export function FinalAction({ data, loading }: Props) {
  if (loading || !data) {
    return (
      <div className="rounded-2xl border border-border bg-card/40 p-8">
        <div className="h-20 bg-border/30 rounded-xl animate-pulse" />
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="relative overflow-hidden rounded-2xl border-2 p-8 lg:p-10 text-center"
      style={{ borderColor: data.color, backgroundColor: data.bgColor }}
    >
      <div
        className="absolute top-0 left-0 right-0 bottom-0 opacity-5 pointer-events-none"
        style={{
          background: `radial-gradient(circle at 50% 0%, ${data.color}, transparent 70%)`,
        }}
      />

      <motion.div
        initial={{ scale: 0.8 }}
        animate={{ scale: 1 }}
        transition={{ duration: 0.5, type: "spring" }}
        className="relative"
      >
        <div className="flex justify-center mb-4" style={{ color: data.color }}>
          {actionIcons[data.action]}
        </div>

        <h2 className="text-[10px] font-mono uppercase tracking-widest text-muted-foreground mb-2">
          AI Final Verdict
        </h2>

        <div
          className="text-4xl lg:text-6xl font-black tracking-tight mb-4"
          style={{ color: data.color }}
        >
          {data.action}
        </div>

        <p className="text-sm text-muted-foreground max-w-2xl mx-auto mb-6 leading-relaxed">
          {data.message}
        </p>

        <div className="flex items-center justify-center gap-6">
          <div className="flex items-center gap-2">
            <div
              className="w-3 h-3 rounded-full"
              style={{ backgroundColor: data.color }}
            />
            <span className="text-xs font-mono text-muted-foreground">
              Confidence: <span className="font-bold text-foreground">{data.score}%</span>
            </span>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}
