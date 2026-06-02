"use client";

import { ReactNode, memo } from "react";
import { motion } from "framer-motion";
import { clsx } from "clsx";

// =====================================================
// PageContainer — wraps all page content with consistent padding
// =====================================================

interface PageContainerProps {
  children: ReactNode;
  className?: string;
}

export function PageContainer({ children, className }: PageContainerProps) {
  return (
    <div className={clsx("page-container space-y-[var(--layout-section-gap)]", className)}>
      {children}
    </div>
  );
}

// =====================================================
// SectionHeader — consistent title/description/action row
// =====================================================

interface SectionHeaderProps {
  title: string;
  description?: string;
  icon?: ReactNode;
  action?: ReactNode;
  loading?: boolean;
  className?: string;
}

export function SectionHeader({ title, description, icon, action, className }: SectionHeaderProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className={clsx(
        "flex flex-col lg:flex-row lg:items-center justify-between gap-3",
        className
      )}
    >
      <div className="flex items-center gap-3 min-w-0">
        {icon && (
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary/10 to-success/10 border border-primary/20 flex items-center justify-center shrink-0">
            {icon}
          </div>
        )}
        <div className="min-w-0">
          <h1 className="text-xl lg:text-2xl font-bold text-foreground tracking-tight truncate">
            {title}
          </h1>
          {description && (
            <p className="text-xs text-muted-foreground truncate">{description}</p>
          )}
        </div>
      </div>
      {action && (
        <div className="flex items-center gap-2 shrink-0">
          {action}
        </div>
      )}
    </motion.div>
  );
}

// =====================================================
// GridSection — standardized grid container for sections
// =====================================================

interface GridSectionProps {
  children: ReactNode;
  className?: string;
  cols?: 2 | 3 | 4 | "kpi" | "fit" ;
}

export function GridSection({ children, className, cols = 2 }: GridSectionProps) {
  const gridClass = cols === "kpi"
    ? "grid-kpi"
    : cols === "fit"
    ? "grid-fit"
    : cols === 4
    ? "grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-[var(--layout-card-gap)]"
    : cols === 3
    ? "grid grid-cols-1 md:grid-cols-3 gap-[var(--layout-card-gap)]"
    : "grid grid-cols-1 lg:grid-cols-2 gap-[var(--layout-card-gap)]";

  return (
    <div className={clsx(gridClass, "section-gap section-gap-last", className)}>
      {children}
    </div>
  );
}

export const MemoSectionHeader = memo(SectionHeader);
