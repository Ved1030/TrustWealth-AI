"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { clsx } from "clsx";
import {
  Newspaper, ExternalLink, ChevronDown, ChevronUp,
} from "lucide-react";

interface NewsItem {
  title: string;
  source: string;
  published_at: string;
}

interface NewsInsightsPanelProps {
  symbol?: string;
  headlines?: NewsItem[];
  loading?: boolean;
  className?: string;
}

const placeholderNews: NewsItem[] = [
  { title: "Market analysis and sentiment data will appear here", source: "TrustWealth", published_at: new Date().toISOString() },
];

function timeAgo(dateStr: string): string {
  try {
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const mins = Math.floor(diffMs / 60000);
    if (mins < 1) return "just now";
    if (mins < 60) return `${mins}m ago`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    return `${days}d ago`;
  } catch {
    return "";
  }
}

export function NewsInsightsPanel({
  symbol = "RELIANCE",
  headlines,
  loading = false,
  className,
}: NewsInsightsPanelProps) {
  const [expanded, setExpanded] = useState(true);
  const items = headlines || placeholderNews;
  const displayItems = expanded ? items : items.slice(0, 3);

  if (loading) {
    return (
      <div className={clsx("rounded-2xl border border-border bg-card/40 p-5", className)}>
        <div className="space-y-3">
          <div className="h-4 w-32 bg-border rounded animate-pulse" />
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-12 bg-border/30 rounded-xl animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className={clsx(
        "rounded-2xl border border-border bg-card/40 overflow-hidden",
        className
      )}
    >
      <div className="p-5">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Newspaper size={14} className="text-primary" />
            <span className="text-xs font-semibold text-muted uppercase tracking-wider">
              News Insights
            </span>
            <span className="text-[10px] text-muted font-mono">{symbol}</span>
          </div>
          <button
            onClick={() => setExpanded(!expanded)}
            className="flex items-center justify-center w-6 h-6 rounded-lg hover:bg-white/5 text-muted hover:text-foreground transition-all"
          >
            {expanded ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
          </button>
        </div>

        {items.length === 0 ? (
          <div className="py-6 text-center">
            <p className="text-xs text-muted">No news available for {symbol}</p>
          </div>
        ) : (
          <div className="space-y-1.5">
            <AnimatePresence>
              {displayItems.map((item, i) => (
                <motion.div
                  key={`${item.title}-${i}`}
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ delay: i * 0.03 }}
                  className="group flex items-start gap-2.5 p-2.5 rounded-xl hover:bg-white/[0.02] transition-colors cursor-pointer"
                  onClick={() => window.open(`/stock/${symbol}`, "_blank")}
                >
                  <div className="w-1.5 h-1.5 rounded-full mt-1.5 shrink-0 bg-primary/60" />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs text-foreground/80 leading-relaxed line-clamp-2 group-hover:text-foreground transition-colors">
                      {item.title}
                    </p>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-[9px] text-muted font-medium uppercase tracking-wider">
                        {item.source}
                      </span>
                      <span className="text-[9px] text-muted">
                        {timeAgo(item.published_at)}
                      </span>
                    </div>
                  </div>
                  <ExternalLink size={10} className="text-muted opacity-0 group-hover:opacity-100 transition-opacity mt-1 shrink-0" />
                </motion.div>
              ))}
            </AnimatePresence>

            {items.length > 3 && !expanded && (
              <button
                onClick={() => setExpanded(true)}
                className="w-full text-[10px] text-primary font-semibold py-1.5 hover:bg-primary/5 rounded-lg transition-colors"
              >
                +{items.length - 3} more headlines
              </button>
            )}
          </div>
        )}
      </div>
    </motion.div>
  );
}
