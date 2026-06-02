"use client";

import { motion } from "framer-motion";
import { Upload, PieChart, ArrowRight } from "lucide-react";

interface PortfolioEmptyStateProps {
  onUploadClick: () => void;
  onManualClick: () => void;
}

export function PortfolioEmptyState({ onUploadClick, onManualClick }: PortfolioEmptyStateProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-2xl border border-border glass p-12 text-center"
    >
      <motion.div
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ type: "spring", stiffness: 200, damping: 15, delay: 0.1 }}
        className="w-20 h-20 rounded-2xl bg-primary/5 border border-primary/10 flex items-center justify-center mx-auto mb-6"
      >
        <PieChart size={36} className="text-primary" />
      </motion.div>

      <h2 className="text-xl font-bold text-foreground mb-2">
        No Portfolio Uploaded
      </h2>
      <p className="text-sm text-muted-foreground max-w-md mx-auto mb-8 leading-relaxed">
        Upload your portfolio to unlock AI-powered investment intelligence.
        Get risk analysis, crash prediction, diversification scoring, and personalized recommendations.
      </p>

      <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
        <button
          onClick={onUploadClick}
          className="h-12 px-8 rounded-xl bg-gradient-to-r from-primary to-success text-primary-foreground text-sm font-semibold hover:shadow-[0_0_25px_rgba(0,255,136,0.4)] transition-all flex items-center gap-2"
        >
          <Upload size={16} />
          Upload Portfolio
        </button>
        <button
          onClick={onManualClick}
          className="h-12 px-8 rounded-xl bg-card border border-border text-foreground text-sm font-semibold hover:bg-elevated transition-all flex items-center gap-2"
        >
          <ArrowRight size={16} />
          Add Manually
        </button>
      </div>

      <div className="mt-8 grid grid-cols-1 sm:grid-cols-3 gap-4 max-w-lg mx-auto">
        {[
          { title: "Risk Analysis", desc: "Detect hidden portfolio risks with AI" },
          { title: "Diversification", desc: "Understand your sector exposure" },
          { title: "Smart Insights", desc: "Get personalized recommendations" },
        ].map((item, i) => (
          <div key={`${item.title}-${i}`} className="p-3 rounded-xl bg-white/[0.02] border border-border">
            <p className="text-xs font-semibold text-foreground mb-0.5">{item.title}</p>
            <p className="text-[10px] text-muted-foreground">{item.desc}</p>
          </div>
        ))}
      </div>
    </motion.div>
  );
}
