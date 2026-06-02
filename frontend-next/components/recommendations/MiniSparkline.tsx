"use client";

import { TrendingUp } from "lucide-react";

interface MiniSparklineProps {
  color?: string;
  width?: number;
  height?: number;
}

export default function MiniSparkline({
  color = "var(--primary)",
  width = 44,
  height = 18,
}: MiniSparklineProps) {
  const pts = "0,14 5,10 10,12 15,6 20,8 25,3 30,5 35,9 44,4";
  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} className="shrink-0 opacity-60">
      <polyline
        points={pts}
        fill="none"
        stroke={color}
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
