"use client";

import { motion, AnimatePresence } from "framer-motion";
import { Bell, TrendingUp, TrendingDown, AlertTriangle, Info, ArrowUpRight, ArrowDownRight } from "lucide-react";
import type { AuditEvent } from "@/types/trust";

const typeConfig = {
  upgrade: { icon: TrendingUp, color: "var(--success)", bg: "bg-success/[0.05] border-success/15" },
  downgrade: { icon: TrendingDown, color: "var(--danger)", bg: "bg-danger/[0.05] border-danger/15" },
  alert: { icon: AlertTriangle, color: "var(--warning)", bg: "bg-warning/[0.05] border-warning/15" },
  warning: { icon: AlertTriangle, color: "var(--danger)", bg: "bg-danger/[0.05] border-danger/15" },
  change: { icon: Info, color: "var(--primary)", bg: "bg-primary/[0.05] border-primary/15" },
};

export function TrustAuditFeed({ events }: { events: AuditEvent[] }) {
  if (!events?.length) return null;
  return (
    <div className="rounded-2xl border border-border glass p-6">
      <div className="flex items-center gap-2 mb-4">
        <Bell size={14} className="text-primary" />
        <h3 className="text-sm font-bold text-foreground">AI Audit Feed</h3>
        <span className="text-[10px] font-mono text-muted-foreground ml-auto">{events.length} events</span>
      </div>
      <div className="space-y-1.5 max-h-[300px] overflow-y-auto no-scrollbar">
        <AnimatePresence>
          {events.map((event, i) => {
            const cfg = typeConfig[event.type] || typeConfig.change;
            const Icon = cfg.icon;
            return (
              <motion.div
                key={event.id}
                initial={{ opacity: 0, x: -12 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.03 }}
                className={`flex items-start gap-3 rounded-xl border p-3 ${cfg.bg}`}
              >
                <Icon size={12} style={{ color: cfg.color }} className="mt-0.5 shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-[11px] text-foreground">{event.message}</p>
                  <p className="text-[9px] text-muted-foreground font-mono mt-0.5">
                    {new Date(event.timestamp).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" })}
                  </p>
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </div>
  );
}
