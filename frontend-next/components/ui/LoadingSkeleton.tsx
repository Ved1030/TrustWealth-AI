"use client";

import { clsx } from "clsx";

function SkeletonPulse({ className, style }: { className?: string; style?: React.CSSProperties }) {
  return (
    <div
      className={clsx(
        "relative overflow-hidden rounded-lg bg-border/60",
        "before:absolute before:inset-0 before:bg-gradient-to-r before:from-transparent before:via-white/[0.03] before:to-transparent before:animate-shimmer",
        className
      )}
      style={style}
    />
  );
}

export function MetricCardSkeleton() {
  return (
    <div className="rounded-2xl border border-border bg-card/60 p-5">
      <div className="space-y-3">
        <SkeletonPulse className="h-3 w-20" />
        <SkeletonPulse className="h-8 w-28" />
        <SkeletonPulse className="h-2 w-16" />
      </div>
    </div>
  );
}

export function ChartSkeleton({ height = 300 }: { height?: number }) {
  return (
    <div className="rounded-2xl border border-border bg-card/40 p-6">
      <div className="flex items-center justify-between mb-4">
        <SkeletonPulse className="h-5 w-32" />
        <SkeletonPulse className="h-8 w-48" />
      </div>
      <SkeletonPulse className={`w-full rounded-xl`} style={{ height }} />
    </div>
  );
}

export function AIInsightSkeleton() {
  return (
    <div className="rounded-2xl border border-border bg-card/40 p-6">
      <div className="flex items-center gap-3 mb-4">
        <SkeletonPulse className="w-10 h-10 rounded-xl" />
        <div className="space-y-1.5 flex-1">
          <SkeletonPulse className="h-4 w-32" />
          <SkeletonPulse className="h-3 w-20" />
        </div>
      </div>
      <div className="space-y-2">
        <SkeletonPulse className="h-3 w-full" />
        <SkeletonPulse className="h-3 w-3/4" />
        <SkeletonPulse className="h-3 w-5/6" />
      </div>
    </div>
  );
}

export function AnalyticsSkeletonGrid() {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
      {Array.from({ length: 6 }).map((_, i) => (
        <MetricCardSkeleton key={i} />
      ))}
    </div>
  );
}

export function PageSkeleton() {
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <SkeletonPulse className="w-10 h-10 rounded-xl" />
        <div className="space-y-1.5">
          <SkeletonPulse className="h-6 w-48" />
          <SkeletonPulse className="h-4 w-32" />
        </div>
      </div>
      <AnalyticsSkeletonGrid />
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <ChartSkeleton />
        </div>
        <div className="space-y-6">
          <AIInsightSkeleton />
          <ChartSkeleton height={250} />
        </div>
      </div>
    </div>
  );
}

export function AILoader() {
  return (
    <div className="flex items-center gap-3 px-4 py-3 rounded-xl bg-primary/5 border border-primary/10">
      <div className="flex items-center gap-1">
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className="w-1.5 h-1.5 rounded-full bg-primary animate-ai-think"
            style={{ animationDelay: `${i * 0.2}s` }}
          />
        ))}
      </div>
      <span className="text-xs font-semibold text-primary tracking-wider">
        AI is analyzing
      </span>
    </div>
  );
}
