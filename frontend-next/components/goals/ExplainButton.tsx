"use client";

import { useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Info, X, Lightbulb, TrendingUp, AlertTriangle, CheckCircle, BarChart3 } from "lucide-react";
import { clsx } from "clsx";

interface ExplainSection {
  title: string;
  content: string;
  icon?: "lightbulb" | "trending" | "alert" | "check" | "chart";
}

interface ExplainButtonProps {
  sections: ExplainSection[];
  title: string;
  className?: string;
}

const iconMap = {
  lightbulb: Lightbulb,
  trending: TrendingUp,
  alert: AlertTriangle,
  check: CheckCircle,
  chart: BarChart3,
};

const colorMap = {
  lightbulb: "text-cyan bg-cyan/10 border-cyan/20",
  trending: "text-primary bg-primary/10 border-primary/20",
  alert: "text-warning bg-warning/10 border-warning/20",
  check: "text-success bg-success/10 border-success/20",
  chart: "text-purple bg-purple/10 border-purple/20",
};

export function ExplainButton({ sections, title, className }: ExplainButtonProps) {
  const [open, setOpen] = useState(false);

  const handleToggle = useCallback(() => setOpen(v => !v), []);

  return (
    <>
      <button
        onClick={handleToggle}
        className={clsx(
          "flex items-center gap-1 px-2 py-1",
          "text-[10px] font-semibold",
          "rounded-lg border border-border/40",
          "bg-white/[0.04] hover:bg-primary/10",
          "text-muted hover:text-primary",
          "hover:border-primary/30",
          "transition-all duration-200",
          className,
        )}
      >
        <Info size={10} />
        Explain
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
            onClick={() => setOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              transition={{ type: "spring", stiffness: 300, damping: 25 }}
              className="bg-card border border-border rounded-2xl w-full max-w-lg max-h-[85vh] overflow-y-auto shadow-2xl"
              onClick={e => e.stopPropagation()}
            >
              <div className="flex items-center justify-between p-5 border-b border-border/50">
                <h3 className="text-base font-bold text-foreground">{title}</h3>
                <button
                  onClick={() => setOpen(false)}
                  className="w-8 h-8 rounded-xl bg-white/5 flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-white/10 transition-all"
                >
                  <X size={16} />
                </button>
              </div>
              <div className="p-5 space-y-4">
                {sections.map((section, i) => {
                  const Icon = section.icon ? iconMap[section.icon] : Info;
                  const colorClass = section.icon ? colorMap[section.icon] : "text-muted-foreground bg-white/5 border-border";
                  return (
                    <motion.div
                      key={i}
                      initial={{ opacity: 0, x: -8 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.08 }}
                      className="flex gap-3"
                    >
                      <div className={clsx("w-9 h-9 rounded-xl flex items-center justify-center border shrink-0 mt-0.5", colorClass)}>
                        <Icon size={16} />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-foreground mb-1">{section.title}</p>
                        <p className="text-xs text-muted-foreground leading-relaxed">{section.content}</p>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
