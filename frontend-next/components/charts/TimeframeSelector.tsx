"use client";

import { clsx } from "clsx";
import type { ChartRange } from "@/types/stock";

interface TimeframeSelectorProps {
  ranges: ChartRange[];
  selected: ChartRange;
  onChange: (range: ChartRange) => void;
  className?: string;
}

export function TimeframeSelector({
  ranges,
  selected,
  onChange,
  className,
}: TimeframeSelectorProps) {
  return (
    <div
      className={clsx(
        "flex gap-0.5 bg-deep p-0.5 rounded-lg border border-border",
        className
      )}
    >
      {ranges.map((r) => (
        <button
          key={r}
          onClick={() => onChange(r)}
          className={clsx(
            "px-3 py-1.5 text-xs font-semibold rounded-md transition-all duration-200",
            selected === r
              ? "bg-primary text-primary-foreground shadow-[0_0_10px_rgba(0,229,255,0.3)]"
              : "text-muted-foreground hover:text-foreground"
          )}
        >
          {r}
        </button>
      ))}
    </div>
  );
}
