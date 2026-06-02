"use client";

import { motion } from "framer-motion";
import { Loader2, FileSearch, Brain, CheckCircle2, AlertTriangle } from "lucide-react";

interface UploadProgressProps {
  state: "idle" | "uploading" | "parsing" | "analyzing" | "success" | "error";
  progress?: number;
  error?: string | null;
}

const steps = [
  { key: "uploading", label: "Uploading file", icon: Loader2 },
  { key: "parsing", label: "Parsing holdings", icon: FileSearch },
  { key: "analyzing", label: "AI analyzing portfolio", icon: Brain },
  { key: "success", label: "Analysis complete", icon: CheckCircle2 },
];

export function UploadProgress({ state, error }: UploadProgressProps) {
  if (state === "idle") return null;

  const isError = state === "error";
  const currentIdx = steps.findIndex((s) => s.key === state);

  return (
    <motion.div
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: "auto" }}
      exit={{ opacity: 0, height: 0 }}
      className="space-y-3"
    >
      <div className="relative">
        {steps.map((step, i) => {
          const isActive = i <= currentIdx && !isError;
          const isCurrent = i === currentIdx && !isError;
          return (
            <div key={step.key} className="flex items-center gap-3 py-2">
              <div className={`relative flex items-center justify-center w-7 h-7 rounded-full border ${
                isActive && !isError
                  ? "border-primary bg-primary/10"
                  : isError
                    ? "border-danger/20 bg-danger/5"
                    : "border-border bg-white/[0.02]"
              }`}>
                {isCurrent ? (
                  <Loader2 size={12} className="text-primary animate-spin" />
                ) : isActive ? (
                  <CheckCircle2 size={12} className="text-success" />
                ) : isError && i === currentIdx ? (
                  <AlertTriangle size={12} className="text-danger" />
                ) : (
                  <div className="w-1.5 h-1.5 rounded-full bg-muted" />
                )}
              </div>
              <span className={`text-xs font-medium ${
                isActive && !isError
                  ? "text-foreground"
                  : isError && i === currentIdx
                    ? "text-danger"
                    : "text-muted"
              }`}>
                {step.label}
              </span>
            </div>
          );
        })}
      </div>

      {error && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="flex items-center gap-2 px-3 py-2 rounded-lg bg-danger/5 border border-danger/10"
        >
          <AlertTriangle size={12} className="text-danger shrink-0" />
          <span className="text-xs text-danger">{error}</span>
        </motion.div>
      )}
    </motion.div>
  );
}
