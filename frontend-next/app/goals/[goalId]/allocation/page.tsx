"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { clsx } from "clsx";
import {
  ArrowLeft, Target, TrendingUp, LineChart,
  Loader2, AlertCircle, BarChart3, PieChart,
  Briefcase, Sparkles, CheckCircle,
} from "lucide-react";
import { LineChart as RechartsLineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, PieChart as RechartsPieChart, Pie, Cell } from "recharts";
import { useAuth } from "@/context/AuthContext";
import { PageContainer, SectionHeader } from "@/components/layout/PageContainer";
import { apiGetAllocationPageData } from "@/services/goal";
import type { AllocationPageData } from "@/types/goals";

function formatIndian(n: number): string {
  return n.toLocaleString("en-IN", { maximumFractionDigits: 0 });
}

function formatCurrency(n: number): string {
  return "₹" + formatIndian(n);
}

const COLORS = ["#22c55e", "#3b82f6", "#a855f7", "#f59e0b", "#ef4444", "#06b6d4", "#ec4899", "#84cc16"];

function LoadingSkeleton() {
  return (
    <PageContainer>
      {[1, 2, 3].map(i => (
        <div key={i} className="rounded-2xl border border-border bg-card/40 p-6 animate-pulse">
          <div className="h-4 w-32 bg-border rounded mb-4" />
          <div className="space-y-2">
            <div className="h-3 w-full bg-border rounded" />
            <div className="h-3 w-3/4 bg-border rounded" />
          </div>
        </div>
      ))}
    </PageContainer>
  );
}

export default function GoalAllocationPage() {
  const { user } = useAuth();
  const userId = String(user?.id || "");
  const params = useParams();
  const router = useRouter();
  const goalId = params?.goalId as string;

  const [data, setData] = useState<AllocationPageData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!userId || !goalId) return;
    setLoading(true);
    setError(null);
    apiGetAllocationPageData(userId, goalId)
      .then(result => {
        if (result) setData(result);
        else setError("No allocation data available for this goal.");
      })
      .catch(e => setError(e?.message || "Failed to load allocation data"))
      .finally(() => setLoading(false));
  }, [userId, goalId]);

  if (loading) return <PageContainer><LoadingSkeleton /></PageContainer>;

  if (error) {
    return (
      <PageContainer>
        <SectionHeader
          title="Goal Allocation"
          description="AI-powered asset allocation for your goal"
          icon={<PieChart size={20} className="text-primary" />}
          action={
            <button onClick={() => router.back()} className="h-10 px-4 rounded-xl bg-card border border-border text-xs font-semibold text-muted-foreground hover:text-foreground transition-all flex items-center gap-1.5">
              <ArrowLeft size={14} /> Back
            </button>
          }
        />
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="flex flex-col items-center justify-center py-16 px-6 rounded-2xl border border-danger/10 glass bg-danger/5"
        >
          <div className="w-16 h-16 rounded-2xl flex items-center justify-center mb-4 border border-danger/20 bg-danger/10">
            <AlertCircle size={28} className="text-danger" />
          </div>
          <h3 className="text-lg font-bold text-foreground mb-2">Failed to load allocation</h3>
          <p className="text-sm text-muted-foreground text-center max-w-md mb-6">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="px-5 py-2.5 rounded-xl text-sm font-semibold border border-danger/20 bg-danger/10 text-danger hover:shadow-[0_0_20px_rgba(255,77,77,0.1)] transition-all"
          >
            Try Again
          </button>
        </motion.div>
      </PageContainer>
    );
  }

  if (!data) return null;

  const allocationEntries = Object.entries(data.allocation || {});
  const sectorEntries = Object.entries(data.current_allocation || {});

  const stocksList = data.stocks
    ? [
        ...(data.stocks.add || []).map(s => ({ symbol: s.symbol, rationale: s.reason, allocation_percentage: s.allocation_pct, risk_level: "moderate" })),
        ...(data.stocks.hold || []).map(s => ({ symbol: s.symbol, rationale: s.reason, allocation_percentage: s.allocation_pct, risk_level: "low" })),
        ...(data.stocks.reduce || []).map(s => ({ symbol: s.symbol, rationale: s.reason, allocation_percentage: s.allocation_pct, risk_level: "high" })),
      ]
    : [];

  return (
    <PageContainer>
      <SectionHeader
        title="Goal Asset Allocation"
        description="AI-recommended asset allocation strategy"
        icon={<PieChart size={20} className="text-primary" />}
        action={
          <button onClick={() => router.back()} className="h-10 px-4 rounded-xl bg-card border border-border text-xs font-semibold text-muted-foreground hover:text-foreground transition-all flex items-center gap-1.5">
            <ArrowLeft size={14} /> Back
          </button>
        }
      />

      {/* Summary Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "Expected CAGR", value: `${(data.expected_cagr * 100).toFixed(1)}%`, icon: TrendingUp, color: "text-success" },
          { label: "Expected Corpus", value: formatCurrency(data.expected_corpus), icon: Briefcase, color: "text-primary" },
          { label: "Goal Probability", value: `${data.goal_probability}%`, icon: Target, color: data.goal_probability >= 80 ? "text-success" : data.goal_probability >= 50 ? "text-warning" : "text-danger" },
          { label: "Recommendations", value: `${stocksList.length + (data.etfs?.length || 0) + (data.mutual_funds?.length || 0)}`, icon: Sparkles, color: "text-cyan" },
        ].map((item, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05 }}
            className="rounded-2xl border border-border glass p-4"
          >
            <div className="flex items-start justify-between mb-2">
              <h3 className="text-[10px] font-semibold text-muted uppercase tracking-wider">{item.label}</h3>
              <div className="w-8 h-8 rounded-lg flex items-center justify-center bg-white/[0.03] border border-border">
                <item.icon size={14} className={item.color} />
              </div>
            </div>
            <p className="text-xl font-bold text-foreground tracking-tight">{item.value}</p>
          </motion.div>
        ))}
      </div>

      {/* Allocation Pie Chart + Current vs Target */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Target Allocation */}
        <div className="rounded-2xl border border-border glass p-5">
          <h3 className="text-sm font-bold text-foreground flex items-center gap-2 mb-4">
            <PieChart size={14} className="text-primary" />
            Recommended Allocation
          </h3>
          {allocationEntries.length > 0 && (
            <div className="flex flex-col sm:flex-row items-center gap-6">
              <RechartsPieChart width={180} height={180}>
                <Pie
                  data={allocationEntries.map(([k, v]) => ({ name: k.replace("_", " ").replace(/\b\w/g, c => c.toUpperCase()), value: v }))}
                  cx={90} cy={90} innerRadius={50} outerRadius={80}
                  paddingAngle={3} dataKey="value"
                >
                  {allocationEntries.map((_, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(v: any) => [`${v}%`, "Allocation"]} />
              </RechartsPieChart>
              <div className="grid grid-cols-1 gap-2 flex-1 w-full">
                {allocationEntries.map(([key, val], i) => (
                  <div key={key} className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-sm shrink-0" style={{ backgroundColor: COLORS[i % COLORS.length] }} />
                    <span className="text-[10px] text-muted-foreground capitalize flex-1">{key.replace("_", " ")}</span>
                    <span className="text-xs font-bold font-mono text-foreground">{val}%</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Current vs Target */}
        <div className="rounded-2xl border border-border glass p-5">
          <h3 className="text-sm font-bold text-foreground flex items-center gap-2 mb-4">
            <BarChart3 size={14} className="text-primary" />
            Current Sector Allocation
          </h3>
          {sectorEntries.length > 0 ? (
            <div className="space-y-3">
              {sectorEntries.map(([sector, pct], i) => (
                <div key={sector}>
                  <div className="flex justify-between text-[10px] mb-1">
                    <span className="text-muted-foreground">{sector}</span>
                    <span className="text-foreground font-mono font-semibold">{pct}%</span>
                  </div>
                  <div className="h-2 bg-border rounded-full overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${Math.min(pct, 100)}%` }}
                      transition={{ duration: 0.8, delay: i * 0.1, ease: "easeOut" }}
                      className="h-full rounded-full"
                      style={{ backgroundColor: COLORS[i % COLORS.length] }}
                    />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-muted-foreground text-center py-8">No current allocation data available.</p>
          )}
        </div>
      </div>

      {/* Stock Recommendations */}
      {stocksList.length > 0 && (
        <div className="rounded-2xl border border-border glass p-5">
          <h3 className="text-sm font-bold text-foreground flex items-center gap-2 mb-4">
            <TrendingUp size={14} className="text-success" />
            Recommended Stocks
            <span className="text-[10px] font-mono text-muted-foreground">{stocksList.length} picks</span>
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-[10px]">
              <thead>
                <tr className="border-b border-border">
                  <th className="text-left py-2 pr-3 text-muted-foreground font-semibold">Symbol</th>
                  <th className="text-right py-2 px-3 text-muted-foreground font-semibold">Allocation</th>
                  <th className="text-right py-2 px-3 text-muted-foreground font-semibold">Allocation %</th>
                  <th className="text-right py-2 px-3 text-muted-foreground font-semibold">Expected Return</th>
                  <th className="text-right py-2 px-3 text-muted-foreground font-semibold">Risk</th>
                  <th className="text-right py-2 pl-3 text-muted-foreground font-semibold">Rationale</th>
                </tr>
              </thead>
              <tbody>
                {stocksList.map((stock: any, i: number) => (
                  <tr key={stock.symbol || i} className="border-b border-border/50 hover:bg-white/[0.01]">
                    <td className="py-2 pr-3 text-foreground font-semibold">{stock.symbol}</td>
                    <td className="text-right py-2 px-3 font-mono">{stock.allocation ? formatCurrency(stock.allocation) : "—"}</td>
                    <td className="text-right py-2 px-3 font-mono">{stock.allocation_percentage != null ? `${stock.allocation_percentage}%` : "—"}</td>
                    <td className="text-right py-2 px-3 font-mono text-success">{stock.expected_return ? `${stock.expected_return}%` : "—"}</td>
                    <td className="text-right py-2 px-3">
                      <span className={clsx(
                        "px-2 py-0.5 rounded text-[9px] font-bold",
                        stock.risk_level === "low" ? "text-success bg-success/10" :
                        stock.risk_level === "moderate" ? "text-warning bg-warning/10" :
                        stock.risk_level === "high" ? "text-danger bg-danger/10" : "text-muted-foreground bg-white/5"
                      )}>
                        {stock.risk_level ? stock.risk_level.charAt(0).toUpperCase() + stock.risk_level.slice(1) : "—"}
                      </span>
                    </td>
                    <td className="text-right py-2 pl-3 text-muted-foreground max-w-[150px] truncate">{stock.rationale || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ETF Recommendations */}
      {data.etfs && data.etfs.length > 0 && (
        <div className="rounded-2xl border border-border glass p-5">
          <h3 className="text-sm font-bold text-foreground flex items-center gap-2 mb-4">
            <LineChart size={14} className="text-cyan" />
            Recommended ETFs
            <span className="text-[10px] font-mono text-muted-foreground">{data.etfs.length} picks</span>
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {data.etfs.map((etf: any, i: number) => (
              <div key={etf.symbol || i} className="p-3 rounded-xl bg-white/[0.02] border border-border">
                <p className="text-xs font-bold text-foreground">{etf.symbol || etf.name}</p>
                <p className="text-[9px] text-muted-foreground">{etf.name}</p>
                {etf.allocation_percentage != null && (
                  <p className="text-[10px] text-foreground font-mono mt-1">Allocation: {etf.allocation_percentage}%</p>
                )}
                {etf.expected_return != null && (
                  <p className="text-[10px] text-success font-mono">Expected: {etf.expected_return}%</p>
                )}
                {etf.rationale && <p className="text-[9px] text-muted-foreground mt-1">{etf.rationale}</p>}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Mutual Fund Recommendations */}
      {data.mutual_funds && data.mutual_funds.length > 0 && (
        <div className="rounded-2xl border border-border glass p-5">
          <h3 className="text-sm font-bold text-foreground flex items-center gap-2 mb-4">
            <Briefcase size={14} className="text-warning" />
            Recommended Mutual Funds
            <span className="text-[10px] font-mono text-muted-foreground">{data.mutual_funds.length} picks</span>
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {data.mutual_funds.map((mf: any, i: number) => (
              <div key={mf.scheme_name || i} className="p-3 rounded-xl bg-white/[0.02] border border-border">
                <p className="text-xs font-bold text-foreground">{mf.name || mf.scheme_name}</p>
                <p className="text-[9px] text-muted-foreground">{mf.category || mf.type}</p>
                {mf.allocation_percentage != null && (
                  <p className="text-[10px] text-foreground font-mono mt-1">Allocation: {mf.allocation_percentage}%</p>
                )}
                {mf.expected_return != null && (
                  <p className="text-[10px] text-success font-mono">Expected: {mf.expected_return}%</p>
                )}
                {mf.rationale && <p className="text-[9px] text-muted-foreground mt-1">{mf.rationale}</p>}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* No recommendations state */}
      {(stocksList.length === 0) &&
       (!data.etfs || data.etfs.length === 0) &&
       (!data.mutual_funds || data.mutual_funds.length === 0) && (
        <div className="rounded-2xl border border-border glass p-8 text-center">
          <div className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4 border border-border bg-white/[0.02]">
            <Sparkles size={28} className="text-muted-foreground" />
          </div>
          <p className="text-sm text-muted-foreground">No specific recommendations available. Try adjusting your goal parameters or risk profile.</p>
        </div>
      )}
    </PageContainer>
  );
}
