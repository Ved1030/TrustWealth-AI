"use client";

import { useState, useCallback, useRef, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Link from "next/link";
import { PageContainer, SectionHeader } from "@/components/layout/PageContainer";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/Card";
import { PortfolioSummary } from "@/components/portfolio/PortfolioSummary";
import { PortfolioAnalysisCard } from "@/components/portfolio/PortfolioAnalysisCard";
import { HoldingsTable } from "@/components/portfolio/HoldingsTable";
import { ManualPortfolioForm } from "@/components/portfolio/ManualPortfolioForm";
import { UploadDropzone } from "@/components/portfolio/UploadDropzone";
import { UploadProgress } from "@/components/portfolio/UploadProgress";
import { AllocationChart } from "@/components/charts/AllocationChart";
import { ChartCard } from "@/components/charts/ChartCard";
import type { ChartCardConfig, ChartCardPortfolio } from "@/components/charts/ChartCard";
import { usePortfolio } from "@/hooks/usePortfolio";
import { getAllocationData } from "@/services/localPortfolio";
import {
  Briefcase, Upload, Plus, PieChart,
  FileText, ArrowRight, Sparkles, RotateCcw, X,
  TrendingUp, TrendingDown, ExternalLink, Crown,
} from "lucide-react";
import type { Holding, ManualHoldingInput } from "@/types/portfolio";

function safeNum(v: any): number | null {
  if (v === null || v === undefined) return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

// PortFolioMetrics — passes actual holding data for chart explanations
function buildPortfolioContext(holdings: Holding[], analysis: any): ChartCardPortfolio {
  const totalValue = analysis?.total_value || holdings.reduce((s, h) => s + h.quantity * (h.avg_price || 0), 0);
  const sortedHoldings = [...holdings]
    .map(h => ({
      symbol: h.symbol,
      sector: h.sector,
      weight: analysis?.holdings_data?.find((d: any) => d.symbol === h.symbol)?.weight ?? (totalValue > 0 ? ((h.quantity * h.avg_price) / totalValue) * 100 : 0),
      current_value: analysis?.holdings_data?.find((d: any) => d.symbol === h.symbol)?.current_price
        ? h.quantity * analysis.holdings_data.find((d: any) => d.symbol === h.symbol).current_price
        : h.quantity * h.avg_price,
      profit_loss: analysis?.holdings_data?.find((d: any) => d.symbol === h.symbol)?.pnl || undefined,
    }))
    .sort((a, b) => b.weight - a.weight);

  return {
    holdings: sortedHoldings,
    riskReport: analysis?.risk_report ? {
      risk_score: analysis.risk_report.risk_score,
      health_score: analysis.risk_report.health_score,
      diversification_score: analysis.risk_report.diversification_score,
      portfolio_grade: analysis.risk_report.portfolio_grade,
    } : null,
  };
}

export default function PortfolioPage() {
  const {
    holdings, analysis, loading,
    uploadState, uploadProgress, error,
    hasHoldings, uploadFile, submitManual,
    removeHolding, editHolding, reset, setUploadState,
  } = usePortfolio();

  const [showManualModal, setShowManualModal] = useState(false);
  const [editingHolding, setEditingHolding] = useState<Holding | null>(null);
  const [onboardingMode, setOnboardingMode] = useState<"select" | "upload" | "manual">("select");
  const uploadInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = useCallback(
    (file: File) => {
      if (uploadState === "uploading" || uploadState === "parsing" || uploadState === "analyzing") return;
      uploadFile(file);
    },
    [uploadFile, uploadState]
  );

  const [submitError, setSubmitError] = useState<string | null>(null);

  const handleManualSubmit = useCallback(
    async (inputs: ManualHoldingInput[]) => {
      setSubmitError(null);
      try {
        await submitManual(inputs);
        setShowManualModal(false);
        setOnboardingMode("select");
      } catch (e: any) {
        setSubmitError(e.message || "Failed to create portfolio");
        setUploadState("idle");
      }
    },
    [submitManual, setUploadState]
  );

  const handleManualBack = useCallback(() => {
    setOnboardingMode("select");
    setSubmitError(null);
  }, []);

  console.log("[PORTFOLIO PAGE] hasHoldings:", hasHoldings, "loading:", loading, "error:", submitError || error);

  const handleReset = useCallback(() => {
    reset();
    setOnboardingMode("select");
  }, [reset]);

  const allocationData = getAllocationData(holdings);
  const totalInvested = holdings.reduce((s, h) => s + h.quantity * h.avg_price, 0);

  // Chart configs
  const chartPortfolio = useMemo(() => buildPortfolioContext(holdings, analysis), [holdings, analysis]);

  const allocationConfig: ChartCardConfig = useMemo(() => ({
    chartId: "portfolio-allocation",
    chartType: "allocation-chart",
    title: "Portfolio Allocation",
    currentValue: analysis?.total_value || totalInvested,
    dataPoints: allocationData.length,
    labels: allocationData.map(a => a.name),
    values: allocationData.map(a => a.value),
    percentages: allocationData.map(a => a.percentage),
  }), [allocationData, analysis, totalInvested]);

  const topHoldingsConfig: ChartCardConfig = useMemo(() => ({
    chartId: "top-holdings",
    chartType: "bar",
    title: "Top Holdings",
    currentValue: holdings.length,
    dataPoints: holdings.length,
    labels: holdings.slice(0, 6).map(h => h.symbol),
    values: [...holdings]
      .map(h => {
        const hd = analysis?.holdings_data?.find((d: any) => d.symbol === h.symbol);
        return hd?.weight ?? (totalInvested > 0 ? (h.quantity * h.avg_price / totalInvested) * 100 : 0);
      }),
  }), [holdings, analysis, totalInvested]);

  if (loading) {
    return (
      <PageContainer>
        <div className="space-y-6 animate-pulse">
          <div className="h-10 w-64 bg-border rounded-lg" />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-32 rounded-2xl border border-border bg-card/40" />
            ))}
          </div>
          <div className="h-64 rounded-2xl border border-border bg-card/40" />
        </div>
      </PageContainer>
    );
  }

  if (!hasHoldings) {
    return (
      <PageContainer>
        <div className="max-w-4xl mx-auto">
          <AnimatePresence mode="wait">
            {onboardingMode === "select" && (
              <motion.div
                key="onboarding-select"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="space-y-8"
              >
                <motion.div
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ type: "spring", stiffness: 200, damping: 20 }}
                  className="text-center pt-8 pb-4"
                >
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ type: "spring", stiffness: 300, damping: 15, delay: 0.15 }}
                    className="w-20 h-20 rounded-2xl bg-gradient-to-br from-primary/20 to-success/20 border border-primary/20 flex items-center justify-center mx-auto mb-6 shadow-[0_0_30px_rgba(0,229,255,0.1)]"
                  >
                    <Sparkles size={36} className="text-primary" />
                  </motion.div>
                  <h1 className="text-3xl lg:text-4xl font-bold text-foreground mb-3 tracking-tight">
                    Build Your AI Portfolio
                  </h1>
                  <p className="text-sm text-muted-foreground max-w-lg mx-auto leading-relaxed">
                    Upload your holdings or enter them manually to unlock AI-powered
                    risk analysis, crash prediction, and personalized recommendations.
                  </p>
                </motion.div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <motion.button
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.2 }}
                    whileHover={{ y: -4, transition: { duration: 0.2 } }}
                    onClick={() => setOnboardingMode("upload")}
                    className="group relative overflow-hidden rounded-2xl border border-primary/20 bg-gradient-to-br from-primary/5 to-success/5 p-8 text-left hover:shadow-[0_0_40px_rgba(0,229,255,0.15)] hover:border-primary/40 transition-all duration-300"
                  >
                    <div className="absolute -top-16 -right-16 w-40 h-40 rounded-full bg-primary/5 blur-3xl group-hover:bg-primary/10 transition-all duration-500" />
                    <div className="relative z-10">
                      <div className="w-14 h-14 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center mb-5 group-hover:shadow-[0_0_20px_rgba(0,229,255,0.2)] transition-all">
                        <Upload size={24} className="text-primary" />
                      </div>
                      <h3 className="text-lg font-bold text-foreground mb-2">Upload Portfolio</h3>
                      <p className="text-xs text-muted-foreground mb-5 leading-relaxed">
                        Upload a CSV file with your holdings. We&apos;ll parse it and
                        run AI analysis automatically.
                      </p>
                      <div className="flex items-center gap-3">
                        <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/[0.03] border border-border/60">
                          <FileText size={11} className="text-muted" />
                          <span className="text-[10px] text-muted font-medium">.csv</span>
                        </div>
                        <span className="text-[10px] text-muted-foreground">
                          symbol, quantity, avg_price
                        </span>
                      </div>
                    </div>
                    <div className="absolute bottom-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity">
                      <ArrowRight size={16} className="text-primary" />
                    </div>
                  </motion.button>

                  <motion.button
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.25 }}
                    whileHover={{ y: -4, transition: { duration: 0.2 } }}
                    onClick={() => setOnboardingMode("manual")}
                    className="group relative overflow-hidden rounded-2xl border border-border bg-card/60 p-8 text-left hover:shadow-[0_0_30px_rgba(0,229,255,0.05)] hover:border-border/80 transition-all duration-300"
                  >
                    <div className="absolute -top-16 -right-16 w-40 h-40 rounded-full bg-white/[0.02] blur-3xl group-hover:bg-white/[0.04] transition-all duration-500" />
                    <div className="relative z-10">
                      <div className="w-14 h-14 rounded-2xl bg-white/[0.03] border border-border flex items-center justify-center mb-5 group-hover:border-border/60 transition-all">
                        <PieChart size={24} className="text-foreground" />
                      </div>
                      <h3 className="text-lg font-bold text-foreground mb-2">Enter Manually</h3>
                      <p className="text-xs text-muted-foreground mb-5 leading-relaxed">
                        Add holdings one by one using our simple form.
                        Perfect for quick entry or a small portfolio.
                      </p>
                      <div className="flex items-center gap-2">
                        <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/[0.03] border border-border/60">
                          <Plus size={11} className="text-muted" />
                          <span className="text-[10px] text-muted font-medium">Add rows</span>
                        </div>
                      </div>
                    </div>
                    <div className="absolute bottom-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity">
                      <ArrowRight size={16} className="text-foreground" />
                    </div>
                  </motion.button>
                </div>

                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.4 }}
                  className="grid grid-cols-3 gap-4 max-w-lg mx-auto"
                >
                  {[
                    { title: "Risk Analysis", desc: "AI-powered risk scoring" },
                    { title: "Diversification", desc: "Sector exposure insights" },
                    { title: "Smart Insights", desc: "Personalized recommendations" },
                  ].map((item, i) => (
                    <div key={i} className="p-3 rounded-xl bg-white/[0.02] border border-border/50 text-center">
                      <p className="text-xs font-semibold text-foreground mb-0.5">{item.title}</p>
                      <p className="text-[10px] text-muted-foreground">{item.desc}</p>
                    </div>
                  ))}
                </motion.div>
              </motion.div>
            )}

            {onboardingMode === "upload" && (
              <motion.div
                key="onboarding-upload"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="space-y-6"
              >
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => setOnboardingMode("select")}
                    className="text-xs text-muted-foreground hover:text-foreground transition-colors"
                  >
                    &larr; Back
                  </button>
                </div>
                <div className="max-w-lg mx-auto pt-8">
                  <UploadDropzone onFileSelect={handleFileSelect} disabled={false} />
                  <AnimatePresence>
                    {(uploadState === "uploading" || uploadState === "parsing" || uploadState === "analyzing") && (
                      <div className="mt-4">
                        <UploadProgress state={uploadState} progress={uploadProgress} error={error} />
                      </div>
                    )}
                  </AnimatePresence>
                  {error && uploadState === "error" && (
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="mt-4 flex items-center gap-2 px-4 py-3 rounded-lg bg-danger/5 border border-danger/10"
                    >
                      <span className="text-xs text-danger">{error}</span>
                    </motion.div>
                  )}
                </div>
              </motion.div>
            )}

            {onboardingMode === "manual" && (
              <motion.div
                key="onboarding-manual"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
              >
                {submitError && (
                  <div className="mb-4 flex items-center gap-2 px-4 py-3 rounded-lg bg-danger/5 border border-danger/10">
                    <span className="text-xs text-danger">{submitError}</span>
                  </div>
                )}
                <ManualPortfolioForm
                  onSubmit={handleManualSubmit}
                  onBack={handleManualBack}
                  loading={uploadState === "uploading"}
                />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </PageContainer>
    );
  }

  return (
    <PageContainer>
      <SectionHeader
        title="Portfolio Overview"
        description="AI-managed portfolio intelligence"
        icon={<Briefcase size={20} className="text-primary" />}
        action={
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowManualModal(true)}
              className="h-9 px-4 rounded-xl bg-primary/10 border border-primary/20 text-primary text-xs font-semibold hover:bg-primary/20 transition-all flex items-center gap-1.5"
            >
              <Plus size={13} />
              Add Holding
            </button>
            <button
              onClick={() => uploadInputRef.current?.click()}
              className="h-9 px-4 rounded-xl bg-white/[0.03] border border-border text-muted-foreground text-xs font-semibold hover:text-foreground hover:bg-white/[0.06] transition-all flex items-center gap-1.5"
            >
              <Upload size={13} />
              Upload
            </button>
            <button
              onClick={handleReset}
              className="h-9 px-4 rounded-xl bg-white/[0.03] border border-border text-muted-foreground text-xs font-semibold hover:text-danger hover:border-danger/20 hover:bg-danger/5 transition-all flex items-center gap-1.5"
            >
              <RotateCcw size={13} />
              Reset
            </button>
            <input
              ref={uploadInputRef}
              type="file"
              accept=".csv,.xlsx"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleFileSelect(file);
              }}
            />
          </div>
        }
      />

      <AnimatePresence>
        {(uploadState === "uploading" || uploadState === "parsing" || uploadState === "analyzing") && (
          <UploadProgress state={uploadState} progress={uploadProgress} error={error} />
        )}
      </AnimatePresence>

      {hasHoldings && analysis && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.3 }}
          className="space-y-6"
        >
          <PortfolioSummary
            totalInvested={analysis.total_invested}
            totalValue={analysis.total_value}
            totalPnl={analysis.total_pnl}
            holdingsCount={holdings.length}
            topHolding={analysis.top_holding}
            analysis={analysis}
          />

          <PortfolioAnalysisCard analysis={analysis} />

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="lg:col-span-2">
              <ChartCard config={allocationConfig} portfolio={chartPortfolio} className="card-chart">
                <AllocationChart data={allocationData} />
              </ChartCard>
            </div>
            <ChartCard config={topHoldingsConfig} portfolio={chartPortfolio} className="card-chart">
              <Card>
                <CardHeader>
                  <CardTitle>
                    <div className="flex items-center gap-2">
                      <Crown size={14} className="text-warning" />
                      <span>Top Holdings</span>
                    </div>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-1.5">
                  {[...holdings]
                    .map((h) => {
                      const hd = analysis?.holdings_data?.find(d => d.symbol === h.symbol);
                      const currentPrice = safeNum(hd?.current_price);
                      const investment = h.quantity * h.avg_price;
                      const currentValue = currentPrice !== null ? h.quantity * currentPrice : null;
                      const pnl = currentValue !== null ? currentValue - investment : null;
                      const pnlPct = pnl !== null && investment > 0 ? (pnl / investment) * 100 : null;
                      const weight = safeNum(hd?.weight);
                      return { ...h, currentPrice, investment, currentValue, pnl, pnlPct, weight };
                    })
                    .sort((a, b) => {
                      const wA = a.weight ?? 0;
                      const wB = b.weight ?? 0;
                      return wB - wA;
                    })
                    .slice(0, 6)
                    .map((h, i) => (
                      <Link
                        key={h.id}
                        href={`/portfolio/stock/${h.symbol}`}
                        className="flex items-center justify-between p-3 rounded-xl bg-white/[0.02] border border-border/50 hover:border-primary/20 hover:bg-primary/[0.02] transition-all group"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span className={`w-5 h-5 rounded-lg flex items-center justify-center text-[10px] font-bold font-mono ${
                            i === 0 ? "bg-warning/10 text-warning border border-warning/20" :
                            i === 1 ? "bg-white/[0.03] text-muted-foreground border border-border" :
                            i === 2 ? "bg-orange/5 text-orange border border-orange/10" :
                            "bg-white/[0.02] text-muted-foreground border border-border"
                          }`}>
                            #{i + 1}
                          </span>
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-foreground group-hover:text-primary transition-colors flex items-center gap-1.5">
                              {h.symbol}
                              <ExternalLink size={9} className="opacity-0 group-hover:opacity-100 transition-opacity" />
                            </p>
                            <p className="text-[10px] text-muted-foreground">{h.sector}</p>
                          </div>
                        </div>
                        <div className="text-right ml-3">
                          {h.weight !== null ? (
                            <p className="text-xs font-bold text-foreground font-mono">{h.weight.toFixed(1)}%</p>
                          ) : (
                            <p className="text-[10px] text-muted-foreground">—</p>
                          )}
                          {h.pnl !== null ? (
                            <p className={`text-[10px] font-semibold font-mono ${h.pnl >= 0 ? "text-success" : "text-danger"}`}>
                              {h.pnl >= 0 ? "+" : ""}₹{Math.abs(h.pnl).toLocaleString("en-IN", { minimumFractionDigits: 0 })}
                            </p>
                          ) : (
                            <p className="text-[10px] text-muted-foreground">—</p>
                          )}
                        </div>
                      </Link>
                    ))}
                </CardContent>
              </Card>
            </ChartCard>
          </div>

          <Card hover={false}>
            <CardHeader>
              <CardTitle>All Holdings ({holdings.length})</CardTitle>
            </CardHeader>
            <CardContent>
              <HoldingsTable
                holdings={holdings}
                analysis={analysis}
                onDelete={removeHolding}
                onEdit={(h) => setEditingHolding(h)}
              />
            </CardContent>
          </Card>
        </motion.div>
      )}

      {showManualModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowManualModal(false)}
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            transition={{ type: "spring", stiffness: 300, damping: 25 }}
            className="relative w-full max-w-4xl max-h-[85vh] overflow-y-auto bg-card border border-border rounded-2xl shadow-2xl shadow-black/40 p-5"
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-bold text-foreground">Add Holdings</h3>
              <button
                onClick={() => setShowManualModal(false)}
                className="w-8 h-8 rounded-lg hover:bg-white/5 text-muted hover:text-foreground transition-all flex items-center justify-center"
              >
                <X size={14} />
              </button>
            </div>
            <ManualPortfolioForm
              onSubmit={(inputs) => {
                setShowManualModal(false);
                handleManualSubmit(inputs);
              }}
              onBack={() => setShowManualModal(false)}
              loading={uploadState === "uploading"}
            />
          </motion.div>
        </div>
      )}

      {editingHolding && (
        <EditHoldingModal
          holding={editingHolding}
          onClose={() => setEditingHolding(null)}
          onSave={(data) => {
            editHolding(editingHolding.id, data);
            setEditingHolding(null);
          }}
        />
      )}
    </PageContainer>
  );
}

function EditHoldingModal({
  holding,
  onClose,
  onSave,
}: {
  holding: Holding;
  onClose: () => void;
  onSave: (data: { symbol: string; quantity: number; avg_price: number; sector: string; notes: string }) => void;
}) {
  const [symbol, setSymbol] = useState(holding.symbol);
  const [quantity, setQuantity] = useState(holding.quantity);
  const [avgPrice, setAvgPrice] = useState(holding.avg_price);
  const [sector, setSector] = useState(holding.sector);
  const [notes, setNotes] = useState(holding.notes);

  const handleSave = () => {
    onSave({ symbol: symbol.toUpperCase(), quantity, avg_price: avgPrice, sector, notes });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
      />
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="relative w-full max-w-md bg-card border border-border rounded-2xl shadow-2xl shadow-black/40 p-6 space-y-4"
      >
        <h3 className="text-base font-bold text-foreground">Edit Holding</h3>
        <div className="space-y-3">
          <div>
            <label className="text-[10px] font-semibold text-muted uppercase tracking-wider block mb-1">Symbol</label>
            <input
              value={symbol}
              onChange={(e) => setSymbol(e.target.value.toUpperCase())}
              className="w-full h-9 bg-background border border-border rounded-lg px-3 text-xs text-foreground outline-none focus:border-primary/30 transition-all font-mono"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[10px] font-semibold text-muted uppercase tracking-wider block mb-1">Quantity</label>
              <input
                type="number"
                value={quantity}
                onChange={(e) => setQuantity(parseFloat(e.target.value) || 0)}
                className="w-full h-9 bg-background border border-border rounded-lg px-3 text-xs text-foreground outline-none focus:border-primary/30 transition-all font-mono"
              />
            </div>
            <div>
              <label className="text-[10px] font-semibold text-muted uppercase tracking-wider block mb-1">Avg Price</label>
              <input
                type="number"
                value={avgPrice}
                onChange={(e) => setAvgPrice(parseFloat(e.target.value) || 0)}
                className="w-full h-9 bg-background border border-border rounded-lg px-3 text-xs text-foreground outline-none focus:border-primary/30 transition-all font-mono"
              />
            </div>
          </div>
          <div>
            <label className="text-[10px] font-semibold text-muted uppercase tracking-wider block mb-1">Sector</label>
            <select
              value={sector}
              onChange={(e) => setSector(e.target.value)}
              className="w-full h-9 bg-background border border-border rounded-lg px-3 text-xs text-foreground outline-none focus:border-primary/30 transition-all"
            >
              {["Technology", "Finance", "Healthcare", "Energy", "Consumer", "Industrial", "Utilities", "Real Estate", "Materials", "Other"].map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-[10px] font-semibold text-muted uppercase tracking-wider block mb-1">Notes</label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={2}
              className="w-full bg-background border border-border rounded-lg px-3 py-2 text-xs text-foreground outline-none focus:border-primary/30 transition-all resize-none"
            />
          </div>
        </div>
        <div className="flex items-center justify-end gap-2 pt-2">
          <button onClick={onClose} className="h-9 px-4 rounded-lg text-xs font-semibold text-muted-foreground hover:text-foreground hover:bg-white/5 transition-all">Cancel</button>
          <button onClick={handleSave} className="h-9 px-5 rounded-lg bg-primary text-primary-foreground text-xs font-semibold hover:shadow-[0_0_20px_rgba(0,229,255,0.3)] transition-all">Save</button>
        </div>
      </motion.div>
    </div>
  );
}
