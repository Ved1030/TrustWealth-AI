"use client";

import { useState, useCallback, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Plus, X, Search, ChevronDown, Calendar,
  Pencil, Trash2, AlertCircle, CheckCircle2,
} from "lucide-react";
import type { ManualHoldingInput } from "@/types/portfolio";
import { searchStocks, getStockBySymbol } from "@/services/localPortfolio";

interface PreviewHolding {
  id: string;
  symbol: string;
  company_name: string;
  quantity: number;
  avg_price: number;
  purchase_date: string;
  currentPrice: number;
}

interface ManualPortfolioFormProps {
  onSubmit: (holdings: ManualHoldingInput[]) => void;
  onBack: () => void;
  loading?: boolean;
}

function formatCurrency(val: number): string {
  if (val >= 10000000) return `₹${(val / 10000000).toFixed(2)}Cr`;
  if (val >= 100000) return `₹${(val / 100000).toFixed(2)}L`;
  return `₹${val.toLocaleString("en-IN")}`;
}

export function ManualPortfolioForm({ onSubmit, onBack, loading }: ManualPortfolioFormProps) {
  const [holdings, setHoldings] = useState<PreviewHolding[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [showDropdown, setShowDropdown] = useState(false);
  const [selectedStock, setSelectedStock] = useState<{ symbol: string; name: string; currentPrice: number } | null>(null);
  const [quantity, setQuantity] = useState("");
  const [buyPrice, setBuyPrice] = useState("");
  const [purchaseDate, setPurchaseDate] = useState(new Date().toISOString().split("T")[0]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const searchRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setShowDropdown(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const results = searchStocks(searchQuery);

  const clearForm = useCallback(() => {
    setSearchQuery("");
    setSelectedStock(null);
    setQuantity("");
    setBuyPrice("");
    setPurchaseDate(new Date().toISOString().split("T")[0]);
    setEditingId(null);
    setErrors({});
    inputRef.current?.focus();
  }, []);

  const selectStock = useCallback((stock: { symbol: string; name: string; currentPrice: number }) => {
    setSelectedStock(stock);
    setSearchQuery(`${stock.name} (${stock.symbol})`);
    setShowDropdown(false);
    setErrors((e) => ({ ...e, stock: "" }));
  }, []);

  const validateForm = useCallback((): boolean => {
    const errs: Record<string, string> = {};
    if (!selectedStock) errs.stock = "Please select a company";
    const qty = parseInt(quantity, 10);
    if (!quantity || isNaN(qty) || qty <= 0) errs.quantity = "Must be greater than 0";
    else if (!Number.isInteger(qty)) errs.quantity = "Must be a whole number";
    const price = parseFloat(buyPrice);
    if (!buyPrice || isNaN(price) || price <= 0) errs.buyPrice = "Must be greater than 0";
    if (!purchaseDate) errs.purchaseDate = "Please select a date";
    else {
      const d = new Date(purchaseDate);
      if (isNaN(d.getTime())) errs.purchaseDate = "Invalid date";
      else if (d > new Date()) errs.purchaseDate = "Date cannot be in the future";
    }
    setErrors(errs);
    return Object.keys(errs).length === 0;
  }, [selectedStock, quantity, buyPrice, purchaseDate]);

  const addHolding = useCallback(() => {
    if (!validateForm()) return;
    if (!selectedStock) return;

    const holding: PreviewHolding = {
      id: editingId || `new_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      symbol: selectedStock.symbol,
      company_name: selectedStock.name,
      quantity: parseInt(quantity, 10),
      avg_price: parseFloat(buyPrice),
      purchase_date: purchaseDate,
      currentPrice: selectedStock.currentPrice,
    };

    if (editingId) {
      setHoldings((prev) => prev.map((h) => (h.id === editingId ? holding : h)));
    } else {
      setHoldings((prev) => [...prev, holding]);
    }

    clearForm();
  }, [selectedStock, quantity, buyPrice, purchaseDate, editingId, validateForm, clearForm]);

  const removeHolding = useCallback((id: string) => {
    setHoldings((prev) => prev.filter((h) => h.id !== id));
  }, []);

  const startEdit = useCallback((holding: PreviewHolding) => {
    setSelectedStock({ symbol: holding.symbol, name: holding.company_name, currentPrice: holding.currentPrice });
    setSearchQuery(`${holding.company_name} (${holding.symbol})`);
    setQuantity(String(holding.quantity));
    setBuyPrice(String(holding.avg_price));
    setPurchaseDate(holding.purchase_date);
    setEditingId(holding.id);
    setErrors({});
    inputRef.current?.focus();
  }, []);

  const handleCreate = useCallback(() => {
    const inputs: ManualHoldingInput[] = holdings.map((h) => ({
      symbol: h.symbol,
      company_name: h.company_name,
      quantity: h.quantity,
      avg_price: h.avg_price,
      purchase_date: h.purchase_date,
      sector: getStockBySymbol(h.symbol)?.sector || "Other",
      notes: "",
    }));
    onSubmit(inputs);
  }, [holdings, onSubmit]);

  const totalInvestment = holdings.reduce((s, h) => s + h.quantity * h.avg_price, 0);
  const totalCurrentValue = holdings.reduce((s, h) => s + h.quantity * h.currentPrice, 0);
  const totalPnl = totalCurrentValue - totalInvestment;
  const returnPercent = totalInvestment > 0 ? (totalPnl / totalInvestment) * 100 : 0;

  return (
    <div className="w-full max-w-4xl mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <button
          onClick={onBack}
          className="text-xs text-muted-foreground hover:text-foreground transition-colors"
        >
          &larr; Back
        </button>
      </div>

      <div className="rounded-2xl border border-border bg-card/80 p-5 space-y-4">
        <h3 className="text-sm font-bold text-foreground">Add Holding</h3>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="relative" ref={searchRef}>
            <label className="text-[10px] font-semibold text-muted uppercase tracking-wider block mb-1">
              Company Name
            </label>
            <div className="relative">
              <Search size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted" />
              <input
                ref={inputRef}
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setShowDropdown(true);
                  if (!e.target.value) setSelectedStock(null);
                }}
                onFocus={() => setShowDropdown(true)}
                placeholder="Search company..."
                className="w-full h-9 bg-background border border-border rounded-lg pl-8 pr-8 text-xs text-foreground placeholder-muted outline-none focus:border-primary/30 transition-all"
              />
              {selectedStock && (
                <button
                  onClick={() => { setSelectedStock(null); setSearchQuery(""); inputRef.current?.focus(); }}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-muted hover:text-foreground"
                >
                  <X size={12} />
                </button>
              )}
            </div>

            <AnimatePresence>
              {showDropdown && results.length > 0 && !selectedStock && (
                <motion.div
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  className="absolute z-20 top-full mt-1 left-0 right-0 bg-card border border-border rounded-xl shadow-xl shadow-black/30 max-h-48 overflow-y-auto"
                >
                  {results.map((stock) => (
                    <button
                      key={stock.symbol}
                      onClick={() => selectStock(stock)}
                      className="w-full flex items-center justify-between px-3 py-2.5 hover:bg-white/[0.03] transition-all text-left border-b border-border/50 last:border-0"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold text-foreground truncate">{stock.name}</p>
                        <p className="text-[10px] text-muted-foreground font-mono">{stock.symbol}</p>
                      </div>
                      <span className="text-xs font-mono text-foreground ml-2">
                        {formatCurrency(stock.currentPrice)}
                      </span>
                    </button>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>

            {errors.stock && (
              <p className="text-[10px] text-danger mt-0.5">{errors.stock}</p>
            )}
          </div>

          <div>
            <label className="text-[10px] font-semibold text-muted uppercase tracking-wider block mb-1">
              Quantity
            </label>
            <input
              type="number"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") addHolding(); }}
              placeholder="0"
              min="1"
              step="1"
              className="w-full h-9 bg-background border border-border rounded-lg px-3 text-xs text-foreground placeholder-muted outline-none focus:border-primary/30 transition-all font-mono"
            />
            {errors.quantity && (
              <p className="text-[10px] text-danger mt-0.5">{errors.quantity}</p>
            )}
          </div>

          <div>
            <label className="text-[10px] font-semibold text-muted uppercase tracking-wider block mb-1">
              Buying Price
            </label>
            <div className="relative">
              <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs text-muted font-mono">₹</span>
              <input
                type="number"
                value={buyPrice}
                onChange={(e) => setBuyPrice(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter") addHolding(); }}
                placeholder="0.00"
                min="0"
                step="0.01"
                className="w-full h-9 bg-background border border-border rounded-lg pl-7 pr-3 text-xs text-foreground placeholder-muted outline-none focus:border-primary/30 transition-all font-mono"
              />
            </div>
            {errors.buyPrice && (
              <p className="text-[10px] text-danger mt-0.5">{errors.buyPrice}</p>
            )}
          </div>

          <div>
            <label className="text-[10px] font-semibold text-muted uppercase tracking-wider block mb-1">
              Purchase Date
            </label>
            <div className="relative">
              <Calendar size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted" />
              <input
                type="date"
                value={purchaseDate}
                onChange={(e) => setPurchaseDate(e.target.value)}
                className="w-full h-9 bg-background border border-border rounded-lg pl-8 pr-3 text-xs text-foreground outline-none focus:border-primary/30 transition-all [color-scheme:dark]"
              />
            </div>
            {errors.purchaseDate && (
              <p className="text-[10px] text-danger mt-0.5">{errors.purchaseDate}</p>
            )}
          </div>
        </div>

        <div className="flex items-center justify-between pt-1">
          <p className="text-[10px] text-muted-foreground">
            {editingId ? "Editing existing holding" : `${holdings.length} holding${holdings.length !== 1 ? "s" : ""} added`}
          </p>
          <div className="flex items-center gap-2">
            {editingId && (
              <button
                onClick={clearForm}
                className="h-8 px-3 rounded-lg text-[10px] font-semibold text-muted-foreground hover:text-foreground hover:bg-white/5 transition-all"
              >
                Cancel Edit
              </button>
            )}
            <button
              onClick={addHolding}
              className="h-8 px-4 rounded-lg bg-primary/10 border border-primary/20 text-primary text-[10px] font-semibold hover:bg-primary/20 hover:shadow-[0_0_15px_rgba(0,229,255,0.15)] transition-all flex items-center gap-1.5"
            >
              <Plus size={11} />
              {editingId ? "Update Holding" : "Add Holding"}
            </button>
          </div>
        </div>
      </div>

      {holdings.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-2xl border border-border bg-card/80 overflow-hidden"
        >
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-border bg-white/[0.02]">
                  <th className="text-left px-4 py-3 text-[10px] font-semibold text-muted uppercase tracking-wider">Company</th>
                  <th className="text-left px-4 py-3 text-[10px] font-semibold text-muted uppercase tracking-wider">Symbol</th>
                  <th className="text-right px-4 py-3 text-[10px] font-semibold text-muted uppercase tracking-wider">Qty</th>
                  <th className="text-right px-4 py-3 text-[10px] font-semibold text-muted uppercase tracking-wider">Buy Price</th>
                  <th className="text-right px-4 py-3 text-[10px] font-semibold text-muted uppercase tracking-wider">Current</th>
                  <th className="text-right px-4 py-3 text-[10px] font-semibold text-muted uppercase tracking-wider">Invested</th>
                  <th className="text-right px-4 py-3 text-[10px] font-semibold text-muted uppercase tracking-wider">P/L</th>
                  <th className="text-center px-4 py-3 text-[10px] font-semibold text-muted uppercase tracking-wider">Date</th>
                  <th className="text-center px-4 py-3" />
                </tr>
              </thead>
              <tbody>
                {holdings.map((h) => {
                  const invested = h.quantity * h.avg_price;
                  const current = h.quantity * h.currentPrice;
                  const pnl = current - invested;
                  const ret = invested > 0 ? (pnl / invested) * 100 : 0;
                  return (
                    <motion.tr
                      key={h.id}
                      initial={{ opacity: 0, x: -8 }}
                      animate={{ opacity: 1, x: 0 }}
                      className="border-b border-border/50 last:border-0 hover:bg-white/[0.01] transition-colors"
                    >
                      <td className="px-4 py-3">
                        <p className="text-xs font-semibold text-foreground">{h.company_name}</p>
                      </td>
                      <td className="px-4 py-3">
                        <span className="text-xs font-mono font-semibold text-primary">{h.symbol}</span>
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-foreground">{h.quantity}</td>
                      <td className="px-4 py-3 text-right font-mono text-foreground">{formatCurrency(h.avg_price)}</td>
                      <td className="px-4 py-3 text-right font-mono text-foreground">{formatCurrency(h.currentPrice)}</td>
                      <td className="px-4 py-3 text-right font-mono text-foreground">{formatCurrency(invested)}</td>
                      <td className={`px-4 py-3 text-right font-mono ${pnl >= 0 ? "text-success" : "text-danger"}`}>
                        {formatCurrency(pnl)}
                        <span className="block text-[9px]">
                          ({ret >= 0 ? "+" : ""}{ret.toFixed(1)}%)
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center text-[10px] text-muted-foreground font-mono">
                        {h.purchase_date ? new Date(h.purchase_date).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) : "-"}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <div className="flex items-center justify-center gap-1">
                          <button
                            onClick={() => startEdit(h)}
                            className="w-7 h-7 rounded-lg hover:bg-white/5 text-muted hover:text-foreground transition-all flex items-center justify-center"
                          >
                            <Pencil size={11} />
                          </button>
                          <button
                            onClick={() => removeHolding(h.id)}
                            className="w-7 h-7 rounded-lg hover:bg-danger/10 text-muted hover:text-danger transition-all flex items-center justify-center"
                          >
                            <Trash2 size={11} />
                          </button>
                        </div>
                      </td>
                    </motion.tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="border-t border-border bg-white/[0.02] px-4 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-4 text-xs">
              <span className="text-muted-foreground">
                Total Invested: <span className="font-mono text-foreground font-semibold">{formatCurrency(totalInvestment)}</span>
              </span>
              <span className="text-muted-foreground">
                Current Value: <span className="font-mono text-foreground font-semibold">{formatCurrency(totalCurrentValue)}</span>
              </span>
              <span className={`font-mono font-semibold ${totalPnl >= 0 ? "text-success" : "text-danger"}`}>
                P/L: {formatCurrency(totalPnl)} ({returnPercent >= 0 ? "+" : ""}{returnPercent.toFixed(2)}%)
              </span>
            </div>
          </div>

          <div className="border-t border-border px-4 py-3 flex items-center justify-between">
            <p className="text-[10px] text-muted-foreground">
              {holdings.length} holding{holdings.length !== 1 ? "s" : ""} ready to create
            </p>
            <button
              onClick={handleCreate}
              disabled={loading}
              className="h-9 px-6 rounded-lg bg-primary text-primary-foreground text-xs font-semibold hover:shadow-[0_0_20px_rgba(0,229,255,0.3)] disabled:opacity-50 transition-all"
            >
              {loading ? "Creating..." : "Create Portfolio"}
            </button>
          </div>
        </motion.div>
      )}

      {holdings.length === 0 && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="text-center py-12"
        >
          <div className="w-16 h-16 rounded-2xl bg-white/[0.02] border border-border/50 flex items-center justify-center mx-auto mb-4">
            <Plus size={28} className="text-muted" />
          </div>
          <p className="text-sm text-muted-foreground">
            Add your first holding to get started
          </p>
          <p className="text-[10px] text-muted-foreground mt-1">
            Search for a company, enter quantity, price, and purchase date
          </p>
        </motion.div>
      )}
    </div>
  );
}
