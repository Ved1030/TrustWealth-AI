"use client";

import { motion } from "framer-motion";
import { PieChart, SearchX, WifiOff, LucideIcon } from "lucide-react";
import { clsx } from "clsx";

interface EmptyStateProps {
  icon?: LucideIcon;
  title: string;
  description: string;
  action?: { label: string; onClick: () => void };
  variant?: "default" | "error" | "offline";
  className?: string;
}

const variants = {
  default: {
    icon: PieChart,
    bg: "bg-primary/5",
    border: "border-primary/10",
    text: "text-primary",
  },
  error: {
    icon: SearchX,
    bg: "bg-danger/5",
    border: "border-danger/10",
    text: "text-danger",
  },
  offline: {
    icon: WifiOff,
    bg: "bg-warning/5",
    border: "border-warning/10",
    text: "text-warning",
  },
};

export function EmptyState({
  icon: CustomIcon,
  title,
  description,
  action,
  variant = "default",
  className,
}: EmptyStateProps) {
  const config = variants[variant];
  const Icon = CustomIcon || config.icon;

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.3, ease: "easeOut" }}
      className={clsx(
        "flex flex-col items-center justify-center py-16 px-6 rounded-2xl border glass",
        config.border,
        className
      )}
    >
      <motion.div
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ type: "spring", stiffness: 200, damping: 15, delay: 0.1 }}
        className={clsx(
          "w-16 h-16 rounded-2xl flex items-center justify-center mb-4 border",
          config.bg,
          config.border
        )}
      >
        <Icon size={28} className={config.text} />
      </motion.div>
      <h3 className="text-lg font-bold text-foreground mb-2">{title}</h3>
      <p className="text-sm text-muted-foreground text-center max-w-md mb-6">
        {description}
      </p>
      {action && (
        <button
          onClick={action.onClick}
          className={clsx(
            "px-5 py-2.5 rounded-xl text-sm font-semibold transition-all duration-200 border",
            config.bg,
            config.border,
            config.text,
            "hover:shadow-[0_0_20px_rgba(0,229,255,0.1)]"
          )}
        >
          {action.label}
        </button>
      )}
    </motion.div>
  );
}
