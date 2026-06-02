"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Plus, Search, Loader2 } from "lucide-react";
import type { ManualHoldingInput } from "@/types/portfolio";

interface AddHoldingModalProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (holdings: ManualHoldingInput[]) => void;
  loading?: boolean;
}

const SECTORS = [
  "Technology", "Finance", "Healthcare", "Energy", "Consumer",
  "Industrial", "Utilities", "Real Estate", "Materials", "Other",
];

export function AddHoldingModal({ open, onClose, onSubmit, loading }: AddHoldingModalProps) {
  const [rows, setRows] = useState<ManualHoldingInput[]>([
    { symbol: "", quantity: 0, avg_price: 0, sector: "Technology", notes: "" },
  ]);

  const addRow = () => {
    setRows([...rows, { symbol: "", quantity: 0, avg_price: 0, sector: "Technology", notes: "" }]);
  };

  const removeRow = (i: number) => {
    if (rows.length === 1) return;
    setRows(rows.filter((_, idx) => idx !== i));
  };

  const updateRow = (i: number, field: keyof ManualHoldingInput, value: string | number) => {
    const updated = [...rows];
    (updated[i] as any)[field] = value;
    setRows(updated);
  };

  const handleSubmit = () => {
    const valid = rows.filter((r) => r.symbol.trim() && r.quantity > 0 && r.avg_price > 0);
    if (valid.length === 0) return;
    onSubmit(valid.map((r) => ({ ...r, symbol: r.symbol.toUpperCase() })));
  };

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            transition={{ type: "spring", stiffness: 300, damping: 25 }}
            className="relative w-full max-w-2xl max-h-[80vh] overflow-y-auto bg-card border border-border rounded-2xl shadow-2xl shadow-black/40"
          >
            <div className="sticky top-0 z-10 flex items-center justify-between px-6 py-4 border-b border-border bg-card/95 backdrop-blur-sm">
              <h3 className="text-base font-bold text-foreground">Add Holdings</h3>
              <button
                onClick={onClose}
                className="w-8 h-8 rounded-lg hover:bg-white/5 text-muted hover:text-foreground transition-all flex items-center justify-center"
              >
                <X size={14} />
              </button>
            </div>

            <div className="p-6 space-y-3">
              <div className="grid grid-cols-12 gap-2 px-3 py-2">
                <span className="col-span-3 text-[10px] font-semibold text-muted uppercase tracking-wider">Symbol</span>
                <span className="col-span-2 text-[10px] font-semibold text-muted uppercase tracking-wider">Qty</span>
                <span className="col-span-2 text-[10px] font-semibold text-muted uppercase tracking-wider">Avg Price</span>
                <span className="col-span-3 text-[10px] font-semibold text-muted uppercase tracking-wider">Sector</span>
                <span className="col-span-2" />
              </div>

              {rows.map((row, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="grid grid-cols-12 gap-2 items-center"
                >
                  <div className="col-span-3 relative">
                    <Search size={10} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted" />
                    <input
                      value={row.symbol}
                      onChange={(e) => updateRow(i, "symbol", e.target.value.toUpperCase())}
                      placeholder="RELIANCE"
                      className="w-full h-9 bg-background border border-border rounded-lg pl-8 pr-2 text-xs text-foreground placeholder-muted outline-none focus:border-primary/30 transition-all font-mono"
                    />
                  </div>
                  <input
                    type="number"
                    value={row.quantity || ""}
                    onChange={(e) => updateRow(i, "quantity", parseFloat(e.target.value) || 0)}
                    placeholder="10"
                    className="col-span-2 h-9 bg-background border border-border rounded-lg px-2 text-xs text-foreground placeholder-muted outline-none focus:border-primary/30 transition-all font-mono"
                  />
                  <input
                    type="number"
                    value={row.avg_price || ""}
                    onChange={(e) => updateRow(i, "avg_price", parseFloat(e.target.value) || 0)}
                    placeholder="2450"
                    className="col-span-2 h-9 bg-background border border-border rounded-lg px-2 text-xs text-foreground placeholder-muted outline-none focus:border-primary/30 transition-all font-mono"
                  />
                  <select
                    value={row.sector}
                    onChange={(e) => updateRow(i, "sector", e.target.value)}
                    className="col-span-3 h-9 bg-background border border-border rounded-lg px-2 text-xs text-foreground outline-none focus:border-primary/30 transition-all"
                  >
                    {SECTORS.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                  <button
                    onClick={() => removeRow(i)}
                    className="col-span-2 flex items-center justify-center h-9 rounded-lg hover:bg-danger/10 text-muted hover:text-danger transition-all"
                  >
                    <X size={12} />
                  </button>
                </motion.div>
              ))}

              <button
                onClick={addRow}
                className="flex items-center gap-1.5 px-3 py-2 rounded-lg hover:bg-white/[0.02] text-muted hover:text-foreground transition-all text-xs"
              >
                <Plus size={12} />
                Add another holding
              </button>
            </div>

            <div className="flex items-center justify-between px-6 py-4 border-t border-border bg-card/95">
              <p className="text-[10px] text-muted-foreground">
                {rows.filter((r) => r.symbol.trim()).length} holdings to add
              </p>
              <div className="flex items-center gap-2">
                <button
                  onClick={onClose}
                  className="h-9 px-4 rounded-lg text-xs font-semibold text-muted-foreground hover:text-foreground hover:bg-white/5 transition-all"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSubmit}
                  disabled={loading}
                  className="h-9 px-5 rounded-lg bg-primary text-primary-foreground text-xs font-semibold hover:shadow-[0_0_20px_rgba(0,229,255,0.3)] disabled:opacity-50 transition-all flex items-center gap-1.5"
                >
                  {loading ? <Loader2 size={12} className="animate-spin" /> : null}
                  {loading ? "Adding..." : "Add Holdings"}
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
