"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { clsx } from "clsx";
import { Heart, TrendingUp, GraduationCap, Gift, Briefcase, Plus, X, AlertCircle } from "lucide-react";
import type { LifeEvent } from "@/types/goals-enhanced";

interface Props {
  events: LifeEvent[];
  onAdd: (event: Partial<LifeEvent>) => Promise<void>;
}

const EVENT_ICONS: Record<string, { icon: any; color: string }> = {
  marriage: { icon: Heart, color: "text-pink bg-pink/10 border-pink/20" },
  promotion: { icon: TrendingUp, color: "text-success bg-success/10 border-success/20" },
  child_education: { icon: GraduationCap, color: "text-cyan bg-cyan/10 border-cyan/20" },
  inheritance: { icon: Gift, color: "text-purple bg-purple/10 border-purple/20" },
  career_change: { icon: Briefcase, color: "text-primary bg-primary/10 border-primary/20" },
};

const EVENT_TYPES = [
  { value: "marriage", label: "Marriage", icon: Heart },
  { value: "promotion", label: "Promotion", icon: TrendingUp },
  { value: "child_education", label: "Child Education", icon: GraduationCap },
  { value: "inheritance", label: "Inheritance", icon: Gift },
  { value: "career_change", label: "Career Change", icon: Briefcase },
];

export function LifeEventsPanel({ events, onAdd }: Props) {
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    event_type: "promotion",
    event_name: "",
    expected_date: "",
    financial_impact: 0,
    impact_type: "positive",
    description: "",
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async () => {
    if (!form.event_name || !form.expected_date) {
      setError("Name and date are required");
      return;
    }
    setSaving(true);
    setError("");
    try {
      await onAdd({
        event_type: form.event_type,
        event_name: form.event_name,
        expected_date: form.expected_date,
        financial_impact: form.financial_impact,
        impact_type: form.impact_type as "positive" | "negative" | "neutral",
        description: form.description,
        is_active: true,
      } as Partial<LifeEvent>);
      setShowForm(false);
      setForm({ event_type: "promotion", event_name: "", expected_date: "", financial_impact: 0, impact_type: "positive", description: "" });
    } catch {
      setError("Failed to save event");
    }
    setSaving(false);
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-xs text-muted-foreground">
          {events.length} active event{events.length !== 1 ? "s" : ""}
        </span>
        <button
          onClick={() => setShowForm(v => !v)}
          className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-primary/10 border border-primary/20 text-primary text-xs font-semibold hover:bg-primary/20 transition-all"
        >
          {showForm ? <X size={12} /> : <Plus size={12} />}
          {showForm ? "Cancel" : "Add Event"}
        </button>
      </div>

      <AnimatePresence>
        {showForm && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <div className="p-4 rounded-xl border border-border bg-white/[0.02] space-y-3">
              {error && (
                <div className="flex items-center gap-1.5 text-xs text-danger">
                  <AlertCircle size={12} /> {error}
                </div>
              )}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] font-semibold text-muted mb-1 block">Event Type</label>
                  <select
                    value={form.event_type}
                    onChange={e => setForm(f => ({ ...f, event_type: e.target.value }))}
                    className="w-full h-9 px-3 rounded-xl bg-card border border-border text-xs text-foreground focus:border-primary/40 focus:outline-none"
                  >
                    {EVENT_TYPES.map(t => (
                      <option key={t.value} value={t.value}>{t.label}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-semibold text-muted mb-1 block">Expected Date</label>
                  <input type="date"
                    value={form.expected_date}
                    onChange={e => setForm(f => ({ ...f, expected_date: e.target.value }))}
                    className="w-full h-9 px-3 rounded-xl bg-card border border-border text-xs text-foreground focus:border-primary/40 focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="text-[10px] font-semibold text-muted mb-1 block">Event Name</label>
                <input
                  value={form.event_name}
                  onChange={e => setForm(f => ({ ...f, event_name: e.target.value }))}
                  placeholder="e.g., Senior Engineer Promotion"
                  className="w-full h-9 px-3 rounded-xl bg-card border border-border text-xs text-foreground focus:border-primary/40 focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] font-semibold text-muted mb-1 block">Financial Impact (₹)</label>
                  <input type="number" min={0}
                    value={form.financial_impact || ""}
                    onChange={e => setForm(f => ({ ...f, financial_impact: parseInt(e.target.value) || 0 }))}
                    className="w-full h-9 px-3 rounded-xl bg-card border border-border text-xs text-foreground focus:border-primary/40 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-semibold text-muted mb-1 block">Impact Type</label>
                  <select
                    value={form.impact_type}
                    onChange={e => setForm(f => ({ ...f, impact_type: e.target.value }))}
                    className="w-full h-9 px-3 rounded-xl bg-card border border-border text-xs text-foreground focus:border-primary/40 focus:outline-none"
                  >
                    <option value="positive">Positive</option>
                    <option value="negative">Negative</option>
                    <option value="neutral">Neutral</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="text-[10px] font-semibold text-muted mb-1 block">Description</label>
                <input
                  value={form.description}
                  onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                  placeholder="Brief description..."
                  className="w-full h-9 px-3 rounded-xl bg-card border border-border text-xs text-foreground focus:border-primary/40 focus:outline-none"
                />
              </div>
              <button
                onClick={handleSubmit}
                disabled={saving}
                className="w-full h-9 rounded-xl bg-gradient-to-r from-primary to-success text-primary-foreground text-xs font-semibold hover:shadow-[0_0_20px_rgba(0,255,136,0.3)] transition-all disabled:opacity-50"
              >
                {saving ? "Saving..." : "Add Life Event"}
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {events.length === 0 && !showForm ? (
        <div className="text-center py-6">
          <Heart size={24} className="text-muted-foreground mx-auto mb-2 opacity-40" />
          <p className="text-xs text-muted-foreground">No life events tracked. Add events like promotions or marriage to see their impact on your goal probability.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {events.map((event, i) => {
            const config = EVENT_ICONS[event.event_type] || { icon: Gift, color: "text-muted-foreground bg-white/5 border-border" };
            const Icon = config.icon;
            return (
              <motion.div
                key={event.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
                className="flex items-start gap-3 p-3 rounded-xl border border-border bg-white/[0.02] hover:bg-white/[0.04] transition-colors"
              >
                <div className={clsx("w-8 h-8 rounded-lg flex items-center justify-center border shrink-0", config.color)}>
                  <Icon size={14} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="text-xs font-semibold text-foreground">{event.event_name}</p>
                    <span className={clsx(
                      "text-[9px] font-bold px-1.5 py-0.5 rounded border",
                      event.impact_type === "positive" ? "text-success border-success/20 bg-success/10" :
                      event.impact_type === "negative" ? "text-danger border-danger/20 bg-danger/10" :
                      "text-muted-foreground border-border bg-white/5"
                    )}>
                      {event.impact_type}
                    </span>
                  </div>
                  <p className="text-[10px] text-muted-foreground mt-0.5">
                    {new Date(event.expected_date).toLocaleDateString("en-IN", { month: "short", year: "numeric" })}
                    {event.financial_impact > 0 && ` · ${"₹" + event.financial_impact.toLocaleString("en-IN")}`}
                  </p>
                  {event.probability_impact !== 0 && (
                    <p className={clsx("text-[10px] font-semibold mt-1", event.probability_impact > 0 ? "text-success" : "text-danger")}>
                      Goal Probability: {event.probability_impact > 0 ? "+" : ""}{event.probability_impact}%
                    </p>
                  )}
                </div>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
}
