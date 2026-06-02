"use client";

import { motion, AnimatePresence } from "framer-motion";
import { X, AlertTriangle } from "lucide-react";

interface CompanyNotFoundModalProps {
  isOpen: boolean;
  query: string;
  onClose: () => void;
  onRetry: () => void;
}

export default function CompanyNotFoundModal({
  isOpen,
  query,
  onClose,
  onRetry,
}: CompanyNotFoundModalProps) {
  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm"
            onClick={onClose}
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            className="fixed inset-0 z-50 flex items-center justify-center pointer-events-none"
          >
            <div
              className="pointer-events-auto bg-card/90 backdrop-blur-xl border border-border/60 rounded-2xl shadow-2xl shadow-black/30 p-6 w-full max-w-sm mx-4"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-warning/10 border border-warning/20 flex items-center justify-center">
                    <AlertTriangle size={20} className="text-warning" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-foreground">
                      Company Not Found
                    </h3>
                    <p className="text-[11px] text-muted-foreground mt-0.5">
                      We couldn&apos;t find &ldquo;{query}&rdquo;
                    </p>
                  </div>
                </div>
                <button
                  onClick={onClose}
                  className="w-6 h-6 rounded-md bg-white/5 flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors"
                >
                  <X size={12} />
                </button>
              </div>

              <div className="space-y-2 mb-4">
                <p className="text-xs text-muted-foreground">
                  Try searching by:
                </p>
                <ul className="space-y-1.5">
                  <li className="text-xs text-foreground/80 flex items-center gap-2">
                    <span className="w-1 h-1 rounded-full bg-primary" />
                    Stock symbol (e.g. RELIANCE.NS, AAPL, TCS.NS)
                  </li>
                  <li className="text-xs text-foreground/80 flex items-center gap-2">
                    <span className="w-1 h-1 rounded-full bg-primary" />
                    Full company name (e.g. Tata Consultancy Services)
                  </li>
                  <li className="text-xs text-foreground/80 flex items-center gap-2">
                    <span className="w-1 h-1 rounded-full bg-primary" />
                    Partial name (e.g. HDFC, Tata, Infosys)
                  </li>
                </ul>
              </div>

              <div className="flex gap-2">
                <button
                  onClick={onRetry}
                  className="flex-1 h-9 rounded-lg bg-primary/10 border border-primary/20 text-xs font-semibold text-primary hover:bg-primary/20 transition-all"
                >
                  Try Again
                </button>
                <button
                  onClick={onClose}
                  className="flex-1 h-9 rounded-lg bg-white/5 border border-border text-xs font-semibold text-muted-foreground hover:text-foreground hover:bg-white/10 transition-all"
                >
                  Close
                </button>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
