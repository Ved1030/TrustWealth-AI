"use client";

import { motion } from "framer-motion";
import { Grid3x3, AlertTriangle } from "lucide-react";
import type { CorrelationMatrix } from "@/types/risk";

interface Props {
  data: CorrelationMatrix | null;
  loading: boolean;
}

function getColor(val: number): string {
  if (val > 0.8) return "rgba(255,77,77,0.7)";
  if (val > 0.6) return "rgba(255,77,77,0.4)";
  if (val > 0.4) return "rgba(255,200,87,0.5)";
  if (val > 0.2) return "rgba(0,229,255,0.4)";
  if (val > 0) return "rgba(0,229,255,0.2)";
  if (val > -0.2) return "rgba(0,255,156,0.2)";
  return "rgba(0,255,156,0.5)";
}

export default function CorrelationRiskMatrix({ data, loading }: Props) {
  if (loading) {
    return (
      <div className="rounded-2xl border border-border bg-card p-6">
        <div className="animate-pulse space-y-3">
          <div className="h-6 w-48 bg-deep rounded" />
          <div className="h-4 w-56 bg-deep rounded" />
          <div className="h-48 bg-deep rounded-xl mt-4" />
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="rounded-2xl border border-border bg-card p-6 text-center">
        <Grid3x3 className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
        <p className="text-sm text-muted-foreground">Correlation data unavailable</p>
      </div>
    );
  }

  const symbols = Object.keys(data);
  const n = symbols.length;

  const dangerousPairs: { a: string; b: string; val: number }[] = [];
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const val = data[symbols[i]]?.[symbols[j]] ?? 0;
      if (val > 0.7) dangerousPairs.push({ a: symbols[i], b: symbols[j], val });
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.25 }}
      className="relative overflow-hidden rounded-2xl border border-border bg-card"
    >
      <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-cyan-500/30 to-transparent" />
      <div className="p-6">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-500/20 to-blue-500/20 border border-cyan-500/20 flex items-center justify-center">
            <Grid3x3 className="w-5 h-5 text-cyan-400" />
          </div>
          <div>
            <h3 className="text-base font-bold text-foreground">Correlation Risk Matrix</h3>
            <p className="text-xs text-muted-foreground">Hidden correlation & dangerous clustering</p>
          </div>
        </div>

        <div className="overflow-x-auto no-scrollbar">
          <table className="w-full text-xs">
            <thead>
              <tr>
                <th className="p-1.5 text-left text-[10px] text-muted-foreground font-medium uppercase tracking-wider" />
                {symbols.map((s) => (
                  <th key={s} className="p-1.5 text-center text-[10px] text-muted-foreground font-medium font-mono">{s.split(".")[0]}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {symbols.map((row, i) => (
                <tr key={row}>
                  <td className="p-1.5 text-[10px] text-muted-foreground font-mono font-medium">{row.split(".")[0]}</td>
                  {symbols.map((col, j) => {
                    const val = data[row]?.[col] ?? 0;
                    const isSelf = i === j;
                    return (
                      <td key={col} className="p-1.5">
                        <div
                          className="w-8 h-8 rounded-md flex items-center justify-center text-[9px] font-mono font-bold"
                          style={{
                            background: isSelf ? "rgba(30,41,59,0.5)" : getColor(val),
                            color: isSelf ? "#64748B" : Math.abs(val) > 0.5 ? "#F8FAFC" : "#94A3B8",
                          }}
                        >
                          {isSelf ? "—" : val.toFixed(2)}
                        </div>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {dangerousPairs.length > 0 && (
          <div className="mt-4 p-3 rounded-xl bg-red-500/5 border border-red-500/20">
            <div className="flex items-center gap-2 mb-2">
              <AlertTriangle className="w-3.5 h-3.5 text-red-400" />
              <span className="text-xs font-semibold text-red-400">Dangerous Asset Clustering</span>
            </div>
            <div className="space-y-1">
              {dangerousPairs.map((p, i) => (
                <div key={i} className="flex items-center justify-between px-2 py-1 rounded bg-red-500/5">
                  <span className="text-[10px] text-muted-foreground">
                    {p.a.split(".")[0]} ↔ {p.b.split(".")[0]}
                  </span>
                  <span className="text-[10px] font-mono font-bold text-red-400">{p.val.toFixed(2)}</span>
                </div>
              ))}
            </div>
            <p className="text-[10px] text-muted-foreground mt-2">High correlation reduces diversification benefit. Consider uncorrelated alternatives.</p>
          </div>
        )}
      </div>
    </motion.div>
  );
}
