"use client";

import { useState, useEffect, useMemo } from "react";
import { useParams } from "next/navigation";
import { motion } from "framer-motion";
import { ArrowLeft, TrendingUp, TrendingDown, Minus, BarChart3, Shield, Brain, Target, Activity, PieChart, AlertTriangle, CheckCircle2, Lightbulb, DollarSign, Building2, Layers, Hash, Percent, Wallet, CandlestickChart } from "lucide-react";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import { apiGetPortfolioStock, type PortfolioStockData } from "@/services/portfolio";
import { getStockHistory } from "@/services/stock";
import type { StockHistory } from "@/types/stock";
import { PortfolioChart } from "@/components/charts/PortfolioChart";

type ChartRange = "1D" | "1W" | "1M" | "3M" | "6M" | "1Y" | "5Y";

function safeNum(v: any): number | null {
  if (v === null || v === undefined) return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

function formatCurrency(v: number | null | undefined): string {
  if (v == null) return "—";
  if (Math.abs(v) >= 1e7) return `₹${(v / 1e7).toFixed(2)}Cr`;
  if (Math.abs(v) >= 1e5) return `₹${(v / 1e5).toFixed(2)}L`;
  return `₹${v.toLocaleString("en-IN", { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`;
}

function formatLargeNumber(v: number | null | undefined): string {
  if (v == null) return "—";
  if (Math.abs(v) >= 1e12) return `₹${(v / 1e12).toFixed(2)}T`;
  if (Math.abs(v) >= 1e9) return `₹${(v / 1e9).toFixed(2)}B`;
  if (Math.abs(v) >= 1e7) return `₹${(v / 1e7).toFixed(2)}Cr`;
  if (Math.abs(v) >= 1e5) return `₹${(v / 1e5).toFixed(2)}L`;
  return `₹${Number(v).toLocaleString("en-IN")}`;
}

function betaLabel(beta: number | null): string {
  if (beta == null) return "—";
  if (beta < 0.8) return "Conservative";
  if (beta < 1.0) return "Low Volatility";
  if (beta < 1.2) return "Market Neutral";
  if (beta < 1.5) return "Aggressive";
  return "High Risk";
}

function MetricBox({ label, value, icon: Icon, color }: { label: string; value: string; icon?: any; color?: string }) {
  return (
    <div className="rounded-xl bg-white/[0.02] border border-border p-3">
      <div className="flex items-center gap-1.5 mb-1">
        {Icon && <Icon size={10} className={color || "text-muted-foreground"} />}
        <span className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">{label}</span>
      </div>
      <p className={`text-sm font-bold font-mono ${color || "text-foreground"}`}>{value}</p>
    </div>
  );
}

export default function PortfolioStockPage() {
  const params = useParams();
  const symbol = typeof params?.symbol === "string" ? decodeURIComponent(params.symbol).toUpperCase() : "";
  const { user } = useAuth();
  const userId = String(user?.id || "");

  const [data, setData] = useState<PortfolioStockData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [history, setHistory] = useState<StockHistory[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [chartRange, setChartRange] = useState<ChartRange>("1M");

  useEffect(() => {
    if (!symbol || !userId) return;
    setLoading(true);
    setError(null);
    Promise.all([
      apiGetPortfolioStock(symbol, userId),
      getStockHistory(symbol, "1M"),
    ])
      .then(([stockData, histData]) => {
        setData(stockData);
        setHistory(histData || []);
      })
      .catch((e) => setError(e?.message || "Failed to load stock data"))
      .finally(() => setLoading(false));
  }, [symbol, userId]);

  const handleRangeChange = async (range: ChartRange) => {
    setChartRange(range);
    setHistoryLoading(true);
    try {
      const hist = await getStockHistory(symbol, range);
      setHistory(hist || []);
    } catch {
      setHistory([]);
    } finally {
      setHistoryLoading(false);
    }
  };

  const pos = data?.user_position;
  const f = data?.fundamentals;

  const scoreCards = useMemo(() => {
    if (!f) return [];
    const beta = safeNum(f.beta);
    const pe = safeNum(f.pe_ratio);
    const roe = f.roe;
    const debtEq = safeNum(f.debt_to_equity);
    const profitMargin = safeNum(f.profit_margins);
    const revGrowth = safeNum(f.revenue_growth);

    const qualityScore = roe != null ? Math.min(100, Math.max(0, roe * 3 + 40)) : null;
    const valuationScore = pe != null ? Math.min(100, Math.max(0, 100 - (pe - 10) * 2)) : null;
    const growthScore = revGrowth != null ? Math.min(100, Math.max(0, revGrowth * 5 + 50)) : null;
    const riskScore = beta != null ? Math.min(100, Math.max(0, beta * 25 + 10)) : null;
    const trustScore = qualityScore != null && valuationScore != null
      ? Math.min(100, Math.max(0, (qualityScore * 0.5 + valuationScore * 0.3 + (debtEq != null && debtEq < 100 ? 20 : 0))))
      : null;

    return [
      { label: "Trust Score", value: trustScore != null ? `${Math.round(trustScore)}%` : "—", color: trustScore != null && trustScore >= 60 ? "text-success" : trustScore != null && trustScore >= 40 ? "text-warning" : "text-danger", icon: Shield },
      { label: "Risk Score", value: riskScore != null ? `${Math.round(riskScore)}/100` : "—", color: riskScore != null && riskScore <= 40 ? "text-success" : riskScore != null && riskScore <= 70 ? "text-warning" : "text-danger", icon: Activity },
      { label: "Growth Score", value: growthScore != null ? `${Math.round(growthScore)}%` : "—", color: growthScore != null && growthScore >= 60 ? "text-success" : "text-warning", icon: TrendingUp },
      { label: "Valuation Score", value: valuationScore != null ? `${Math.round(valuationScore)}%` : "—", color: valuationScore != null && valuationScore >= 50 ? "text-success" : "text-warning", icon: Target },
      { label: "Quality Score", value: qualityScore != null ? `${Math.round(qualityScore)}%` : "—", color: qualityScore != null && qualityScore >= 60 ? "text-success" : "text-warning", icon: Brain },
    ];
  }, [f]);

  if (!symbol) {
    return (
      <div className="max-w-7xl mx-auto p-6 lg:p-8">
        <p className="text-muted-foreground">Invalid symbol</p>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto p-6 lg:p-8 space-y-6">
      {/* Back button */}
      <Link
        href="/portfolio"
        className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors"
      >
        <ArrowLeft size={14} />
        Back to Portfolio
      </Link>

      {/* Stock Header */}
      <motion.div
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-2xl border border-border glass p-6 space-y-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <h1 className="text-2xl lg:text-3xl font-bold text-foreground tracking-tight">{symbol}</h1>
              {data?.sector && (
                <span className="px-2 py-0.5 rounded-md bg-primary/5 border border-primary/10 text-[10px] font-semibold text-primary">{data.sector}</span>
              )}
            </div>
            <p className="text-sm text-muted-foreground">{data?.company_name || "Loading..."}</p>
            {f?.industry && <p className="text-[11px] text-muted-foreground/70 mt-0.5">{f.industry}</p>}
          </div>
          {data?.price != null && (
            <div className="text-right">
              <p className="text-3xl font-bold text-foreground font-mono">₹{data.price.toLocaleString("en-IN", { minimumFractionDigits: 2 })}</p>
              <p className={`text-sm font-semibold font-mono ${data.change >= 0 ? "text-success" : "text-danger"}`}>
                {data.change >= 0 ? "+" : ""}{data.change.toFixed(2)} ({data.change_percent >= 0 ? "+" : ""}{data.change_percent.toFixed(2)}%)
              </p>
            </div>
          )}
        </div>

        {data?.price == null && (
          <div className="rounded-lg bg-warning/5 border border-warning/10 p-3 text-[11px] text-warning">
            Live price unavailable for {symbol}. Showing portfolio data only.
          </div>
        )}

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2">
          <MetricBox label="52W High" value={f?.fifty_two_high ? `₹${Number(f.fifty_two_high).toLocaleString("en-IN")}` : "—"} icon={TrendingUp} color="text-success" />
          <MetricBox label="52W Low" value={f?.fifty_two_low ? `₹${Number(f.fifty_two_low).toLocaleString("en-IN")}` : "—"} icon={TrendingDown} color="text-danger" />
          <MetricBox label="Market Cap" value={formatLargeNumber(f?.market_cap)} icon={Building2} />
          <MetricBox label="P/E" value={f?.pe_ratio != null ? f.pe_ratio.toFixed(2) : "—"} icon={Hash} />
          <MetricBox label="ROE" value={f?.roe != null ? `${f.roe.toFixed(1)}%` : "—"} icon={Percent} color="text-primary" />
          <MetricBox label="Beta" value={f?.beta != null ? `${f.beta.toFixed(2)} (${betaLabel(f.beta)})` : "—"} icon={BarChart3} />
          <MetricBox label="EPS" value={f?.eps != null ? `₹${f.eps.toFixed(2)}` : "—"} icon={DollarSign} />
          <MetricBox label="Div Yield" value={f?.dividend_yield != null ? `${f.dividend_yield.toFixed(2)}%` : "—"} icon={Percent} />
        </div>
      </motion.div>

      {error && (
        <div className="rounded-xl bg-danger/5 border border-danger/10 p-4 text-xs text-danger">{error}</div>
      )}

      {loading && (
        <div className="space-y-6 animate-pulse">
          <div className="h-48 rounded-2xl border border-border bg-card/40" />
          <div className="h-32 rounded-2xl border border-border bg-card/40" />
          <div className="h-48 rounded-2xl border border-border bg-card/40" />
        </div>
      )}

      {!loading && data && (
        <>
          {/* User Position */}
          {pos?.has_position && (
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.05 }}
              className="rounded-2xl border border-border glass p-6 space-y-4"
            >
              <div className="flex items-center gap-2">
                <Wallet size={16} className="text-primary" />
                <h3 className="text-sm font-bold text-foreground">Your Position</h3>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
                <MetricBox label="Quantity" value={String(pos.quantity)} icon={Layers} />
                <MetricBox label="Avg Buy Price" value={`₹${pos.avg_price.toLocaleString("en-IN", { minimumFractionDigits: 2 })}`} icon={DollarSign} />
                <MetricBox label="Current Price" value={`₹${pos.current_price.toLocaleString("en-IN", { minimumFractionDigits: 2 })}`} icon={Activity} />
                <MetricBox label="Investment" value={`₹${pos.investment.toLocaleString("en-IN", { minimumFractionDigits: 0 })}`} icon={Target} />
                <MetricBox label="Current Value" value={`₹${pos.current_value.toLocaleString("en-IN", { minimumFractionDigits: 0 })}`} icon={TrendingUp} color={pos.pnl >= 0 ? "text-success" : "text-danger"} />
                <MetricBox label="P&L" value={`${pos.pnl >= 0 ? "+" : ""}₹${pos.pnl.toLocaleString("en-IN", { minimumFractionDigits: 0 })}`} icon={pos.pnl >= 0 ? TrendingUp : TrendingDown} color={pos.pnl >= 0 ? "text-success" : "text-danger"} />
                <MetricBox label="P&L %" value={`${pos.pnl_percent >= 0 ? "+" : ""}${pos.pnl_percent.toFixed(2)}%`} color={pos.pnl_percent >= 0 ? "text-success" : "text-danger"} />
              </div>
            </motion.div>
          )}

          {/* Price Chart */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="rounded-2xl border border-border glass p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CandlestickChart size={16} className="text-primary" />
                <h3 className="text-sm font-bold text-foreground">Price Chart</h3>
              </div>
              <div className="flex items-center gap-1">
                {(["1D", "1W", "1M", "3M", "6M", "1Y", "5Y"] as ChartRange[]).map((r) => (
                  <button
                    key={r}
                    onClick={() => handleRangeChange(r)}
                    className={`px-2.5 py-1 rounded-lg text-[10px] font-semibold transition-all ${
                      chartRange === r
                        ? "bg-primary/10 text-primary border border-primary/20"
                        : "text-muted-foreground hover:text-foreground hover:bg-white/[0.03] border border-transparent"
                    }`}
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>
            <PortfolioChart data={history} symbol={symbol} loading={historyLoading || loading} />
          </motion.div>

          {/* Fundamentals */}
          {f && (
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.15 }}
              className="rounded-2xl border border-border glass p-6 space-y-4"
            >
              <div className="flex items-center gap-2">
                <Building2 size={16} className="text-primary" />
                <h3 className="text-sm font-bold text-foreground">Company Fundamentals</h3>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-2">
                <MetricBox label="Revenue" value={formatLargeNumber(f.revenue)} icon={DollarSign} />
                <MetricBox label="Profit Margin" value={f.profit_margins != null ? `${f.profit_margins.toFixed(1)}%` : "—"} icon={Percent} />
                <MetricBox label="Revenue Growth" value={f.revenue_growth != null ? `${f.revenue_growth.toFixed(1)}%` : "—"} icon={TrendingUp} color={f.revenue_growth != null && f.revenue_growth > 0 ? "text-success" : "text-danger"} />
                <MetricBox label="Earnings Growth" value={f.earnings_growth != null ? `${f.earnings_growth.toFixed(1)}%` : "—"} icon={TrendingUp} color={f.earnings_growth != null && f.earnings_growth > 0 ? "text-success" : "text-danger"} />
                <MetricBox label="ROE" value={f.roe != null ? `${f.roe.toFixed(1)}%` : "—"} icon={Percent} color="text-primary" />
                <MetricBox label="Debt/Equity" value={f.debt_to_equity != null ? f.debt_to_equity.toFixed(2) : "—"} icon={BarChart3} color={f.debt_to_equity != null && f.debt_to_equity < 100 ? "text-success" : f.debt_to_equity != null && f.debt_to_equity < 200 ? "text-warning" : "text-danger"} />
                <MetricBox label="EPS" value={f.eps != null ? `₹${f.eps.toFixed(2)}` : "—"} icon={DollarSign} />
                <MetricBox label="P/E" value={f.pe_ratio != null ? f.pe_ratio.toFixed(2) : "—"} icon={Hash} />
                <MetricBox label="P/B" value={f.price_to_book != null ? f.price_to_book.toFixed(2) : "—"} icon={Hash} />
                <MetricBox label="Div Yield" value={f.dividend_yield != null ? `${f.dividend_yield.toFixed(2)}%` : "—"} icon={Percent} />
                <MetricBox label="Market Cap" value={formatLargeNumber(f.market_cap)} icon={Building2} />
                <MetricBox label="Beta" value={f.beta != null ? f.beta.toFixed(2) : "—"} icon={BarChart3} />
                <MetricBox label="Promoter Holding" value={f.held_percent_insiders != null ? `${f.held_percent_insiders.toFixed(1)}%` : "—"} icon={Shield} />
                <MetricBox label="Inst. Holding" value={f.held_percent_institutions != null ? `${f.held_percent_institutions.toFixed(1)}%` : "—"} icon={Brain} />
              </div>
              {f.long_business_summary && (
                <p className="text-[11px] text-muted-foreground/80 leading-relaxed">{f.long_business_summary}</p>
              )}
            </motion.div>
          )}

          {/* AI Analysis Scores */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="rounded-2xl border border-border glass p-6 space-y-4"
          >
            <div className="flex items-center gap-2">
              <Brain size={16} className="text-primary" />
              <h3 className="text-sm font-bold text-foreground">AI Stock Analysis</h3>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              {scoreCards.map((s) => (
                <div key={s.label} className="flex flex-col items-center gap-2 p-4 rounded-xl bg-white/[0.02] border border-border">
                  <s.icon size={20} className={s.color || "text-muted-foreground"} />
                  <span className="text-[10px] font-semibold text-muted-foreground">{s.label}</span>
                  <span className={`text-lg font-bold font-mono ${s.color || "text-foreground"}`}>{s.value}</span>
                </div>
              ))}
            </div>
          </motion.div>

          {/* AI Insights */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.25 }}
              className="rounded-2xl border border-border glass p-6 space-y-3"
            >
              <div className="flex items-center gap-1.5">
                <CheckCircle2 size={14} className="text-success" />
                <h4 className="text-[10px] font-semibold text-success uppercase tracking-wider">Strengths</h4>
              </div>
              {f?.roe != null && f.roe > 15 && <p className="text-[11px] text-foreground/80">• High ROE of {f.roe.toFixed(1)}% — efficient capital use</p>}
              {f?.profit_margins != null && f.profit_margins > 15 && <p className="text-[11px] text-foreground/80">• Strong profit margins at {f.profit_margins.toFixed(1)}%</p>}
              {f?.revenue_growth != null && f.revenue_growth > 10 && <p className="text-[11px] text-foreground/80">• Consistent revenue growth of {f.revenue_growth.toFixed(1)}%</p>}
              {f?.debt_to_equity != null && f.debt_to_equity < 50 && <p className="text-[11px] text-foreground/80">• Low debt-to-equity ratio — strong balance sheet</p>}
              {f?.pe_ratio != null && f.pe_ratio < 20 && <p className="text-[11px] text-foreground/80">• Attractive valuation with P/E of {f.pe_ratio.toFixed(1)}</p>}
              {f?.beta != null && f.beta < 1 && <p className="text-[11px] text-foreground/80">• Low beta ({f.beta.toFixed(2)}) — defensive stock</p>}
              {(f?.roe == null || f.roe <= 15) && (f?.profit_margins == null || f.profit_margins <= 15) && <p className="text-[11px] text-muted-foreground italic">No significant strengths identified</p>}
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="rounded-2xl border border-border glass p-6 space-y-3"
            >
              <div className="flex items-center gap-1.5">
                <AlertTriangle size={14} className="text-warning" />
                <h4 className="text-[10px] font-semibold text-warning uppercase tracking-wider">Weaknesses</h4>
              </div>
              {f?.debt_to_equity != null && f.debt_to_equity > 200 && <p className="text-[11px] text-foreground/80">• High debt-to-equity of {f.debt_to_equity.toFixed(1)} — elevated financial risk</p>}
              {f?.pe_ratio != null && f.pe_ratio > 40 && <p className="text-[11px] text-foreground/80">• Expensive valuation with P/E of {f.pe_ratio.toFixed(1)}</p>}
              {f?.revenue_growth != null && f.revenue_growth < 0 && <p className="text-[11px] text-foreground/80">• Negative revenue growth of {f.revenue_growth.toFixed(1)}%</p>}
              {f?.profit_margins != null && f.profit_margins < 5 && <p className="text-[11px] text-foreground/80">• Thin profit margins at {f.profit_margins.toFixed(1)}%</p>}
              {f?.roe != null && f.roe < 8 && <p className="text-[11px] text-foreground/80">• Low ROE of {f.roe.toFixed(1)}% — capital inefficiency</p>}
              {f?.beta != null && f.beta > 1.5 && <p className="text-[11px] text-foreground/80">• High beta ({f.beta.toFixed(2)}) — significant market risk</p>}
              {(f?.debt_to_equity == null || f.debt_to_equity <= 200) && (f?.pe_ratio == null || f.pe_ratio <= 40) && <p className="text-[11px] text-muted-foreground italic">No significant weaknesses detected</p>}
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.35 }}
              className="rounded-2xl border border-border glass p-6 space-y-3"
            >
              <div className="flex items-center gap-1.5">
                <Lightbulb size={14} className="text-primary" />
                <h4 className="text-[10px] font-semibold text-primary uppercase tracking-wider">Opportunities</h4>
              </div>
              {f?.revenue_growth != null && f.revenue_growth > 15 && <p className="text-[11px] text-foreground/80">• Strong growth trajectory — consider increasing position</p>}
              {f?.pe_ratio != null && f.pe_ratio < 15 && f.revenue_growth != null && f.revenue_growth > 10 && <p className="text-[11px] text-foreground/80">• Growth at reasonable price — potential value buy</p>}
              {pos?.weight != null && pos.weight < 5 && pos?.pnl_percent != null && pos.pnl_percent > 0 && <p className="text-[11px] text-foreground/80">• Profitable position with low allocation — room to increase</p>}
              {f?.dividend_yield != null && f.dividend_yield > 2 && <p className="text-[11px] text-foreground/80">• Attractive dividend yield of {f.dividend_yield.toFixed(1)}% — passive income</p>}
              {f?.beta != null && f.beta < 0.8 && pos?.weight != null && pos.weight > 20 && <p className="text-[11px] text-foreground/80">• Low-beta anchor position — portfolio stabilizer</p>}
              {f?.held_percent_institutions != null && f.held_percent_institutions > 30 && <p className="text-[11px] text-foreground/80">• Strong institutional holding ({f.held_percent_institutions.toFixed(0)}%) — vote of confidence</p>}
              {(f?.revenue_growth == null || f.revenue_growth <= 15) && (f?.pe_ratio == null || f.pe_ratio >= 15) && <p className="text-[11px] text-muted-foreground italic">No specific opportunities identified</p>}
            </motion.div>
          </div>

          {/* Portfolio Impact */}
          {pos?.has_position && (
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
              className="rounded-2xl border border-border glass p-6 space-y-4"
            >
              <div className="flex items-center gap-2">
                <PieChart size={16} className="text-primary" />
                <h3 className="text-sm font-bold text-foreground">Portfolio Impact</h3>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <MetricBox label="Portfolio Weight" value={`${pos.weight.toFixed(1)}%`} icon={PieChart} color="text-primary" />
                <MetricBox label="Sector Exposure" value={`${pos.sector_exposure.toFixed(1)}%`} icon={Layers} color={pos.sector_exposure > 30 ? "text-warning" : "text-muted-foreground"} />
                <MetricBox label="P&L Contribution" value={`${data?.user_position?.pnl != null && data?.user_position?.pnl >= 0 ? "+" : ""}₹${(data?.user_position?.pnl || 0).toLocaleString("en-IN", { minimumFractionDigits: 0 })}`} icon={data?.user_position?.pnl != null && data?.user_position?.pnl >= 0 ? TrendingUp : TrendingDown} color={data?.user_position?.pnl != null && data?.user_position?.pnl >= 0 ? "text-success" : "text-danger"} />
                <MetricBox label="Diversification Impact" value={pos.weight > 30 ? "High Concentration" : pos.weight > 15 ? "Moderate" : "Well Diversified"} icon={Brain} color={pos.weight > 30 ? "text-danger" : pos.weight > 15 ? "text-warning" : "text-success"} />
              </div>
            </motion.div>
          )}
        </>
      )}
    </div>
  );
}
