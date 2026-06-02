"use client";

import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Upload, Plus, RefreshCw, BarChart3 } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { usePortfolioUpload } from "@/hooks/usePortfolioUpload";
import { UploadDropzone } from "./UploadDropzone";
import { UploadProgress } from "./UploadProgress";
import { HoldingsTable } from "./HoldingsTable";
import { AddHoldingModal } from "./AddHoldingModal";
import { PortfolioSummary } from "./PortfolioSummary";
import { PortfolioAnalysisCard } from "./PortfolioAnalysisCard";
import { PortfolioEmptyState } from "./PortfolioEmptyState";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/Card";
import type { Holding } from "@/types/portfolio";

export function PortfolioUpload() {
  const { user } = useAuth();
  const userId = user?.id;
  const {
    holdings,
    analysis,
    uploadState,
    uploadProgress,
    error,
    uploadFile,
    submitManual,
    loadPortfolio,
    removeHolding,
    editHolding,
  } = usePortfolioUpload();

  const [showManualModal, setShowManualModal] = useState(false);
  const [editingHolding, setEditingHolding] = useState<Holding | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    if (userId && !loaded) {
      loadPortfolio(userId);
      setLoaded(true);
    }
  }, [userId, loaded, loadPortfolio]);

  const handleFileSelect = useCallback((file: File) => {
    if (userId) uploadFile(userId, file);
  }, [userId, uploadFile]);

  const handleManualSubmit = useCallback(async (holdings: any[]) => {
    if (userId) {
      await submitManual(userId, holdings);
      setShowManualModal(false);
    }
  }, [userId, submitManual]);

  const hasHoldings = holdings.length > 0;
  const totalInvested = holdings.reduce((sum, h) => sum + h.quantity * h.avg_price, 0);

  return (
    <div className="space-y-6">
      {!hasHoldings && uploadState === "idle" ? (
        <PortfolioEmptyState
          onUploadClick={() => {}}
          onManualClick={() => setShowManualModal(true)}
        />
      ) : (
        <>
          {hasHoldings && analysis && (
            <>
              <PortfolioSummary
                totalInvested={totalInvested}
                totalValue={analysis.total_value}
                totalPnl={analysis.total_pnl}
                holdingsCount={holdings.length}
                topHolding={analysis.top_holding}
              />
              <PortfolioAnalysisCard analysis={analysis} />
            </>
          )}

          <Card hover={false}>
            <CardHeader>
              <div className="flex items-center justify-between w-full">
                <CardTitle>Holdings ({holdings.length})</CardTitle>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setShowManualModal(true)}
                    className="h-8 px-3 rounded-lg bg-primary/10 border border-primary/20 text-primary text-[10px] font-semibold hover:bg-primary/20 transition-all flex items-center gap-1"
                  >
                    <Plus size={11} />
                    Add
                  </button>
                  <button
                    onClick={() => document.getElementById("portfolio-upload-input")?.click()}
                    className="h-8 px-3 rounded-lg bg-white/[0.03] border border-border text-muted-foreground text-[10px] font-semibold hover:text-foreground transition-all flex items-center gap-1"
                  >
                    <Upload size={11} />
                    Upload
                  </button>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="mb-4">
                <UploadDropzone onFileSelect={handleFileSelect} disabled={uploadState === "uploading" || uploadState === "parsing" || uploadState === "analyzing"} />
              </div>
              <AnimatePresence>
                {(uploadState === "uploading" || uploadState === "parsing" || uploadState === "analyzing") && (
                  <UploadProgress state={uploadState} progress={uploadProgress} error={error} />
                )}
              </AnimatePresence>
              <HoldingsTable
                holdings={holdings}
                onDelete={removeHolding}
                onEdit={(h) => setEditingHolding(h)}
              />
            </CardContent>
          </Card>
        </>
      )}

      <AddHoldingModal
        open={showManualModal}
        onClose={() => setShowManualModal(false)}
        onSubmit={handleManualSubmit}
        loading={uploadState === "uploading"}
      />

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
    </div>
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
