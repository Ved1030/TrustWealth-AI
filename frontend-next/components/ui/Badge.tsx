"use client";

import { clsx } from "clsx";

interface BadgeProps {
  children: React.ReactNode;
  variant?: "default" | "primary" | "success" | "danger" | "warning" | "info";
  className?: string;
}

const variants = {
  default: "text-muted-foreground bg-white/5 border-border",
  primary: "text-primary bg-primary/10 border-primary/20",
  success: "text-success bg-success/10 border-success/20",
  danger: "text-danger bg-danger/10 border-danger/20",
  warning: "text-warning bg-warning/10 border-warning/20",
  info: "text-cyan bg-cyan/10 border-cyan/20",
};

export function Badge({ children, variant = "default", className }: BadgeProps) {
  return (
    <span
      className={clsx(
        "inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold rounded-lg border",
        variants[variant],
        className
      )}
    >
      {children}
    </span>
  );
}
