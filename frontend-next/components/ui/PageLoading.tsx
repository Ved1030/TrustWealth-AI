"use client";

export function PageLoadingSkeleton() {
  return (
    <div className="max-w-7xl mx-auto p-6 lg:p-8 space-y-6 animate-pulse">
      <div className="flex items-center gap-4">
        <div className="w-10 h-10 rounded-xl bg-border/60" />
        <div className="space-y-1.5">
          <div className="h-6 w-48 bg-border/60 rounded-lg" />
          <div className="h-4 w-32 bg-border/60 rounded-lg" />
        </div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-28 rounded-2xl border border-border bg-card/40" />
        ))}
      </div>
      <div className="h-64 rounded-2xl border border-border bg-card/40" />
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 h-72 rounded-2xl border border-border bg-card/40" />
        <div className="h-72 rounded-2xl border border-border bg-card/40" />
      </div>
    </div>
  );
}
