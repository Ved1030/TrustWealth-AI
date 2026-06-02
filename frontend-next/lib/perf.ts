"use client";

const marks = new Map<string, number>();
const counters = new Map<string, number>();
const timings = new Map<string, number[]>();

export function perfStart(label: string): void {
  if (typeof window === "undefined") return;
  marks.set(label, performance.now());
}

export function perfEnd(label: string): number | null {
  if (typeof window === "undefined") return null;
  const start = marks.get(label);
  if (!start) return null;
  const duration = performance.now() - start;
  marks.delete(label);

  const arr = timings.get(label) || [];
  arr.push(duration);
  if (arr.length > 100) arr.shift();
  timings.set(label, arr);

  if (duration > 100) {
    console.warn(`[PERF] ${label}: ${duration.toFixed(1)}ms (SLOW)`);
  }
  return duration;
}

export function perfCount(label: string): void {
  counters.set(label, (counters.get(label) || 0) + 1);
}

export function perfReport(): Record<string, any> {
  const report: Record<string, any> = {};
  for (const [label, vals] of timings) {
    const avg = vals.reduce((a, b) => a + b, 0) / vals.length;
    report[label] = {
      count: vals.length,
      avg: avg.toFixed(1) + "ms",
      max: Math.max(...vals).toFixed(1) + "ms",
      min: Math.min(...vals).toFixed(1) + "ms",
    };
  }
  return report;
}

export function logRender(name: string): void {
  perfCount(`render:${name}`);
}

export function logApiCall(url: string, duration: number): void {
  if (duration > 500) {
    console.warn(`[API] ${url}: ${duration.toFixed(0)}ms`);
  }
}
