"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { PageContainer, SectionHeader } from "@/components/layout/PageContainer";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/Card";
import {
  Settings, User, Palette, Bell, Shield, LogOut, ChevronRight, X,
  Check, Loader2, Key, Smartphone, Globe, Lock, Camera,
} from "lucide-react";
import { clsx } from "clsx";
import { useAuth } from "@/context/AuthContext";
import { useSettings } from "@/hooks/useSettings";
import type { UserPreferences, NotificationSettings, PortfolioPreferences, SecuritySettings, SessionInfo } from "@/types/settings";

// ─── SAVE STATUS BADGE ─────────────────────────────────────────
function SaveBadge({ status }: { status: "idle" | "saving" | "saved" | "error" }) {
  if (status === "idle") return null;
  return (
    <motion.span
      initial={{ opacity: 0, scale: 0.8 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.8 }}
      className={clsx(
        "inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold",
        status === "saving" && "text-warning bg-warning/10",
        status === "saved" && "text-success bg-success/10",
        status === "error" && "text-danger bg-danger/10",
      )}
    >
      {status === "saving" && <Loader2 size={10} className="animate-spin" />}
      {status === "saved" && <Check size={10} />}
      {status === "error" && <X size={10} />}
      {status === "saving" ? "Saving..." : status === "saved" ? "Saved" : "Failed"}
    </motion.span>
  );
}

// ─── MODAL ──────────────────────────────────────────────────────
function Modal({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: React.ReactNode }) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            transition={{ type: "spring", damping: 25, stiffness: 300 }}
            className="w-full max-w-md bg-card border border-border rounded-2xl shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-border">
              <h3 className="text-sm font-semibold text-foreground">{title}</h3>
              <button onClick={onClose} className="w-7 h-7 rounded-lg hover:bg-white/5 flex items-center justify-center text-muted hover:text-foreground transition-colors cursor-pointer">
                <X size={14} />
              </button>
            </div>
            <div className="p-5">{children}</div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

// ─── PROFILE EDIT MODAL ──────────────────────────────────────
function ProfileEditModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { user, updateProfile, refreshUser } = useAuth();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [country, setCountry] = useState("");
  const [timezone, setTimezone] = useState("");
  const [status, setStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [uploadStatus, setUploadStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open && user) {
      setName(user.name || "");
      setPhone(user.phoneNumber || "");
      setCountry(user.country || "");
      setTimezone(user.timezone || "");
      setStatus("idle");
    }
  }, [open, user]);

  const handleSave = async () => {
    if (!name.trim()) {
      setStatus("error");
      setTimeout(() => setStatus("idle"), 3000);
      return;
    }
    if (phone && !/^[\d\s\-\+\(\)]{7,20}$/.test(phone)) {
      setStatus("error");
      setTimeout(() => setStatus("idle"), 3000);
      return;
    }
    setStatus("saving");
    try {
      await updateProfile({ name: name.trim(), phoneNumber: phone, country, timezone });
      setStatus("saved");
      setTimeout(() => setStatus("idle"), 2000);
    } catch {
      setStatus("error");
      setTimeout(() => setStatus("idle"), 3000);
    }
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadStatus("saving");
    try {
      const { apiUploadAvatar } = await import("@/services/settings");
      const avatarUrl = await apiUploadAvatar(file);
      await updateProfile({ avatar: avatarUrl });
      await refreshUser();
      setUploadStatus("saved");
      setTimeout(() => setUploadStatus("idle"), 2000);
    } catch {
      setUploadStatus("error");
      setTimeout(() => setUploadStatus("idle"), 3000);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Edit Profile">
      <div className="space-y-5">
        <div className="flex flex-col items-center gap-3">
          <div className="relative w-20 h-20 rounded-full bg-gradient-to-br from-primary to-success flex items-center justify-center shadow-lg shadow-primary/20 overflow-hidden group">
            {user?.avatar ? (
              <img src={user.avatar} alt="" className="w-full h-full object-cover" />
            ) : (
              <span className="text-2xl font-black text-primary-foreground">
                {user?.name?.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2) || "U"}
              </span>
            )}
            <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center cursor-pointer" onClick={() => fileRef.current?.click()}>
              <Camera size={18} className="text-white" />
            </div>
          </div>
          <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/gif,image/webp" className="hidden" onChange={handleAvatarUpload} />
          <button onClick={() => fileRef.current?.click()} className="text-[11px] text-primary hover:underline cursor-pointer">
            Change Photo
          </button>
          <SaveBadge status={uploadStatus} />
        </div>

        <div>
          <label className="text-[10px] font-semibold text-muted uppercase tracking-wider block mb-1.5">Full Name</label>
          <input value={name} onChange={(e) => setName(e.target.value)}
            className="w-full h-10 bg-background border border-border rounded-xl px-3 text-sm text-foreground placeholder-muted outline-none focus:border-primary/30 transition-all" />
        </div>

        <div>
          <label className="text-[10px] font-semibold text-muted uppercase tracking-wider block mb-1.5">Email</label>
          <input value={user?.email || ""} disabled
            className="w-full h-10 bg-background border border-border rounded-xl px-3 text-sm text-muted-foreground outline-none cursor-not-allowed" />
        </div>

        <div>
          <label className="text-[10px] font-semibold text-muted uppercase tracking-wider block mb-1.5">Phone Number</label>
          <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+1 234 567 890"
            className="w-full h-10 bg-background border border-border rounded-xl px-3 text-sm text-foreground placeholder-muted outline-none focus:border-primary/30 transition-all" />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-[10px] font-semibold text-muted uppercase tracking-wider block mb-1.5">Country</label>
            <select value={country} onChange={(e) => setCountry(e.target.value)}
              className="w-full h-10 bg-background border border-border rounded-xl px-3 text-sm text-foreground outline-none focus:border-primary/30 transition-all">
              <option value="">Select...</option>
              <option value="India">India</option>
              <option value="United States">United States</option>
              <option value="United Kingdom">United Kingdom</option>
              <option value="Canada">Canada</option>
              <option value="Australia">Australia</option>
              <option value="Singapore">Singapore</option>
              <option value="UAE">UAE</option>
              <option value="Other">Other</option>
            </select>
          </div>
          <div>
            <label className="text-[10px] font-semibold text-muted uppercase tracking-wider block mb-1.5">Timezone</label>
            <select value={timezone} onChange={(e) => setTimezone(e.target.value)}
              className="w-full h-10 bg-background border border-border rounded-xl px-3 text-sm text-foreground outline-none focus:border-primary/30 transition-all">
              <option value="">Select...</option>
              <option value="Asia/Kolkata">Asia/Kolkata (IST)</option>
              <option value="America/New_York">America/New_York (EST)</option>
              <option value="America/Chicago">America/Chicago (CST)</option>
              <option value="America/Denver">America/Denver (MST)</option>
              <option value="America/Los_Angeles">America/Los_Angeles (PST)</option>
              <option value="Europe/London">Europe/London (GMT)</option>
              <option value="Europe/Berlin">Europe/Berlin (CET)</option>
              <option value="Asia/Dubai">Asia/Dubai (GST)</option>
              <option value="Asia/Singapore">Asia/Singapore (SGT)</option>
              <option value="Australia/Sydney">Australia/Sydney (AEST)</option>
            </select>
          </div>
        </div>

        <div className="flex items-center gap-3 pt-2">
          <button onClick={handleSave} disabled={status === "saving"}
            className="h-9 px-5 rounded-lg bg-primary text-primary-foreground text-xs font-semibold hover:shadow-[0_0_20px_rgba(0,229,255,0.3)] disabled:opacity-50 transition-all cursor-pointer">
            {status === "saving" ? "Saving..." : "Save Changes"}
          </button>
          <SaveBadge status={status} />
        </div>
      </div>
    </Modal>
  );
}

// ─── PROFILE CARD ─────────────────────────────────────────────
function ProfileCard({ onOpenProfile }: { onOpenProfile: () => void }) {
  const { user } = useAuth();
  const items = [
    { label: "Full Name", value: user?.name || "", editable: true },
    { label: "Email Address", value: user?.email || "", editable: false },
    { label: "Profile Picture", value: user?.avatar ? "Uploaded" : "None", editable: true },
    { label: "Phone Number", value: user?.phoneNumber || "Not set", editable: true },
    { label: "Country", value: user?.country || "Not set", editable: true },
    { label: "Timezone", value: user?.timezone || "Not set", editable: true },
    { label: "Member Since", value: user?.createdAt ? new Date(user.createdAt).toLocaleDateString() : "", editable: false },
    { label: "Account Type", value: user?.subscriptionTier ? `${user.subscriptionTier.charAt(0).toUpperCase() + user.subscriptionTier.slice(1)} Tier` : "Free Tier", editable: false },
  ];

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0 }} className="card-insight">
      <Card>
        <CardHeader>
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center">
              <User size={16} className="text-primary" />
            </div>
            <div>
              <CardTitle>Profile</CardTitle>
              <p className="text-xs text-muted-foreground mt-0.5">Manage your personal information and display preferences</p>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-1">
            {items.map((item) => (
              <div
                key={item.label}
                onClick={item.editable ? onOpenProfile : undefined}
                className={clsx(
                  "flex items-center justify-between px-3 py-2 rounded-lg transition-colors group",
                  item.editable ? "hover:bg-white/[0.02] cursor-pointer" : ""
                )}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className="text-xs text-muted-foreground group-hover:text-foreground transition-colors shrink-0">{item.label}</span>
                  <span className="text-[10px] text-muted truncate max-w-[120px]">{item.value}</span>
                </div>
                {item.editable && <ChevronRight size={12} className="text-muted group-hover:text-foreground transition-colors shrink-0" />}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}

// ─── PREFERENCES CARD ─────────────────────────────────────────
const PREF_FIELDS: { key: keyof UserPreferences; label: string; options: { value: string; label: string }[] }[] = [
  { key: "theme", label: "Theme", options: [{ value: "dark", label: "Dark" }, { value: "light", label: "Light" }, { value: "system", label: "System" }] },
  { key: "language", label: "Language", options: [{ value: "english", label: "English" }, { value: "hindi", label: "Hindi" }, { value: "gujarati", label: "Gujarati" }] },
  { key: "default_dashboard", label: "Default Dashboard", options: [{ value: "dashboard", label: "Dashboard" }, { value: "portfolio", label: "Portfolio" }, { value: "recommendations", label: "Recommendations" }, { value: "market-intelligence", label: "Market Intelligence" }] },
  { key: "chart_preference", label: "Chart Preferences", options: [{ value: "candlestick", label: "Candlestick" }, { value: "line", label: "Line" }, { value: "area", label: "Area" }] },
  { key: "currency", label: "Currency", options: [{ value: "inr", label: "INR" }, { value: "usd", label: "USD" }, { value: "eur", label: "EUR" }] },
  { key: "number_format", label: "Number Format", options: [{ value: "indian", label: "Indian (1,00,000)" }, { value: "international", label: "International (100,000)" }] },
];

function PreferencesCard({ prefs, onUpdate }: { prefs: UserPreferences | null; onUpdate: (key: keyof UserPreferences, value: any) => Promise<void> }) {
  const [local, setLocal] = useState<UserPreferences | null>(null);
  const [status, setStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [activeField, setActiveField] = useState<string | null>(null);
  const p = local || prefs;

  const handleChange = async (key: keyof UserPreferences, value: string) => {
    const updated = { ...p, [key]: value } as UserPreferences;
    setLocal(updated);
    setStatus("saving");
    try {
      await onUpdate(key, value);
      setStatus("saved");
      setTimeout(() => setStatus("idle"), 2000);
    } catch {
      setLocal(null);
      setStatus("error");
      setTimeout(() => setStatus("idle"), 3000);
    }
    setActiveField(null);
  };

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }} className="card-insight">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center">
                <Palette size={16} className="text-primary" />
              </div>
              <div>
                <CardTitle>Preferences</CardTitle>
                <p className="text-xs text-muted-foreground mt-0.5">Customize your terminal experience</p>
              </div>
            </div>
            <SaveBadge status={status} />
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-1">
            {PREF_FIELDS.map((field) => {
              const currentVal = (p as any)?.[field.key] || field.options[0].value;
              const currentLabel = field.options.find((o) => o.value === currentVal)?.label || currentVal;
              return (
                <div key={field.key} className="relative">
                  <div
                    onClick={() => setActiveField(activeField === field.key ? null : field.key)}
                    className="flex items-center justify-between px-3 py-2 rounded-lg hover:bg-white/[0.02] transition-colors cursor-pointer group"
                  >
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-muted-foreground group-hover:text-foreground transition-colors">{field.label}</span>
                      <span className="text-[10px] text-muted">{currentLabel}</span>
                    </div>
                    <ChevronRight size={12} className={clsx("text-muted group-hover:text-foreground transition-all", activeField === field.key && "rotate-90")} />
                  </div>
                  <AnimatePresence>
                    {activeField === field.key && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                        className="overflow-hidden"
                      >
                        <div className="px-3 pb-2 flex flex-wrap gap-1.5">
                          {field.options.map((opt) => (
                            <button
                              key={opt.value}
                              onClick={() => handleChange(field.key, opt.value)}
                              className={clsx(
                                "px-3 py-1.5 rounded-lg text-xs font-medium border transition-all cursor-pointer",
                                currentVal === opt.value
                                  ? "bg-primary/10 border-primary/30 text-primary"
                                  : "bg-white/5 border-border text-muted hover:text-foreground hover:border-primary/20"
                              )}
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}

// ─── NOTIFICATIONS CARD ──────────────────────────────────────
const NOTIF_FIELDS: { key: keyof NotificationSettings; label: string; description?: string }[] = [
  { key: "price_alerts", label: "Price Alerts", description: "Get notified when prices change significantly" },
  { key: "ai_recommendations", label: "AI Recommendations", description: "Receive AI-powered investment suggestions" },
  { key: "risk_warnings", label: "Risk Warnings", description: "Get alerts about portfolio risks" },
  { key: "email_digest", label: "Email Digest", description: "Receive periodic email summaries" },
];

function NotificationsCard({ notifs, onToggle, onFrequency }: { notifs: NotificationSettings | null; onToggle: (key: keyof NotificationSettings, value: boolean) => Promise<void>; onFrequency: (freq: string) => Promise<void> }) {
  const [local, setLocal] = useState<NotificationSettings | null>(null);
  const [status, setStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const n = local || notifs;

  const handleToggle = async (key: keyof NotificationSettings, value: boolean) => {
    const updated = { ...n, [key]: value } as NotificationSettings;
    setLocal(updated);
    setStatus("saving");
    try {
      await onToggle(key, value);
      setStatus("saved");
      setTimeout(() => setStatus("idle"), 2000);
    } catch {
      setLocal(null);
      setStatus("error");
      setTimeout(() => setStatus("idle"), 3000);
    }
  };

  const handleFreq = async (freq: string) => {
    const updated = { ...n, email_digest_frequency: freq } as NotificationSettings;
    setLocal(updated);
    setStatus("saving");
    try {
      await onFrequency(freq);
      setStatus("saved");
      setTimeout(() => setStatus("idle"), 2000);
    } catch {
      setLocal(null);
      setStatus("error");
      setTimeout(() => setStatus("idle"), 3000);
    }
  };

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="card-insight">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center">
                <Bell size={16} className="text-primary" />
              </div>
              <div>
                <CardTitle>Notifications</CardTitle>
                <p className="text-xs text-muted-foreground mt-0.5">Configure alert and notification settings</p>
              </div>
            </div>
            <SaveBadge status={status} />
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-1">
            {NOTIF_FIELDS.map((field) => (
              <div key={field.key} className="flex items-center justify-between px-3 py-2.5 rounded-lg hover:bg-white/[0.02] transition-colors group">
                <div>
                  <span className="text-xs text-muted-foreground group-hover:text-foreground transition-colors block">{field.label}</span>
                  {field.description && <span className="text-[10px] text-muted/60">{field.description}</span>}
                </div>
                <button
                  onClick={() => handleToggle(field.key, !(n as any)?.[field.key])}
                  className={clsx(
                    "w-10 h-5 rounded-full transition-all relative cursor-pointer shrink-0",
                    (n as any)?.[field.key] ? "bg-primary" : "bg-white/10"
                  )}
                >
                  <div className={clsx(
                    "w-3.5 h-3.5 rounded-full bg-white absolute top-0.5 transition-all shadow-sm",
                    (n as any)?.[field.key] ? "left-[22px]" : "left-[2px]"
                  )} />
                </button>
              </div>
            ))}
            {(n as any)?.email_digest && (
              <div className="px-3 pt-1">
                <label className="text-[10px] font-semibold text-muted uppercase tracking-wider block mb-1.5">Email Digest Frequency</label>
                <div className="flex gap-1.5">
                  {["daily", "weekly", "monthly"].map((freq) => (
                    <button
                      key={freq}
                      onClick={() => handleFreq(freq)}
                      className={clsx(
                        "px-3 py-1.5 rounded-lg text-xs font-medium border transition-all cursor-pointer",
                        (n as any)?.email_digest_frequency === freq
                          ? "bg-primary/10 border-primary/30 text-primary"
                          : "bg-white/5 border-border text-muted hover:text-foreground"
                      )}
                    >
                      {freq.charAt(0).toUpperCase() + freq.slice(1)}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}

// ─── ACCOUNT CARD ──────────────────────────────────────────────
function AccountCard({ subscriptionTier }: { subscriptionTier?: string }) {
  const { user, logout } = useAuth();
  const [showPw, setShowPw] = useState(false);
  const [curPw, setCurPw] = useState("");
  const [newPw, setNewPw] = useState("");
  const [pwStatus, setPwStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [sessions, setSessions] = useState<SessionInfo[]>([]);
  const [showSessions, setShowSessions] = useState(false);
  const [showPwForm, setShowPwForm] = useState(false);

  const loadSessions = useCallback(async () => {
    try {
      const { apiGetSessions } = await import("@/services/settings");
      const s = await apiGetSessions();
      setSessions(s);
    } catch {
      setSessions([]);
    }
  }, []);

  const handlePasswordChange = async () => {
    if (!curPw || !newPw) return;
    setPwStatus("saving");
    try {
      const { apiChangePassword } = await import("@/services/settings");
      await apiChangePassword(curPw, newPw);
      setPwStatus("saved");
      setCurPw("");
      setNewPw("");
      setTimeout(() => { setPwStatus("idle"); setShowPwForm(false); }, 2000);
    } catch {
      setPwStatus("error");
      setTimeout(() => setPwStatus("idle"), 3000);
    }
  };

  const handleLogoutAll = async () => {
    try {
      const { apiDeleteAllSessions } = await import("@/services/settings");
      await apiDeleteAllSessions();
      await logout();
    } catch {
      await logout();
    }
  };

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }} className="card-insight">
      <Card>
        <CardHeader>
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center">
              <Shield size={16} className="text-primary" />
            </div>
            <div>
              <CardTitle>Account</CardTitle>
              <p className="text-xs text-muted-foreground mt-0.5">Account security and subscription management</p>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-1">
            {/* Password */}
            <div className="px-3 py-2 rounded-lg hover:bg-white/[0.02] transition-colors cursor-pointer group" onClick={() => setShowPwForm(!showPwForm)}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Key size={12} className="text-muted" />
                  <span className="text-xs text-muted-foreground group-hover:text-foreground transition-colors">Password</span>
                </div>
                <ChevronRight size={12} className={clsx("text-muted group-hover:text-foreground transition-all", showPwForm && "rotate-90")} />
              </div>
              <AnimatePresence>
                {showPwForm && (
                  <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden pt-3 space-y-3">
                    <div className="relative">
                      <input type={showPw ? "text" : "password"} value={curPw} onChange={(e) => setCurPw(e.target.value)} placeholder="Current password"
                        className="w-full h-9 bg-background border border-border rounded-lg px-3 pr-8 text-xs text-foreground placeholder-muted outline-none focus:border-primary/30" />
                      <button onClick={() => setShowPw(!showPw)} className="absolute right-2 top-1/2 -translate-y-1/2 text-muted cursor-pointer"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg></button>
                    </div>
                    <input type="password" value={newPw} onChange={(e) => setNewPw(e.target.value)} placeholder="New password (min 6 chars)"
                      className="w-full h-9 bg-background border border-border rounded-lg px-3 text-xs text-foreground placeholder-muted outline-none focus:border-primary/30" />
                    <div className="flex items-center gap-2">
                      <button onClick={handlePasswordChange} disabled={pwStatus === "saving" || !curPw || !newPw || newPw.length < 6}
                        className="h-8 px-4 rounded-lg bg-primary text-primary-foreground text-[10px] font-semibold disabled:opacity-50 transition-all cursor-pointer">
                        {pwStatus === "saving" ? "Changing..." : "Change"}
                      </button>
                      <SaveBadge status={pwStatus} />
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Sessions */}
            <div className="px-3 py-2 rounded-lg hover:bg-white/[0.02] transition-colors cursor-pointer group" onClick={() => { setShowSessions(!showSessions); if (!showSessions) loadSessions(); }}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Smartphone size={12} className="text-muted" />
                  <span className="text-xs text-muted-foreground group-hover:text-foreground transition-colors">Sessions</span>
                </div>
                <ChevronRight size={12} className={clsx("text-muted group-hover:text-foreground transition-all", showSessions && "rotate-90")} />
              </div>
              <AnimatePresence>
                {showSessions && (
                  <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden pt-3 space-y-2">
                    {sessions.length === 0 ? (
                      <p className="text-[10px] text-muted">No active sessions found</p>
                    ) : (
                      sessions.slice(0, 5).map((s) => (
                        <div key={s.id} className="flex items-center justify-between px-2 py-1.5 rounded-lg bg-white/[0.02]">
                          <div>
                            <p className="text-[10px] text-foreground font-medium">{s.user_agent?.slice(0, 40) || "Unknown device"}</p>
                            <p className="text-[9px] text-muted">Last active: {s.last_active ? new Date(s.last_active).toLocaleDateString() : "N/A"}</p>
                          </div>
                        </div>
                      ))
                    )}
                    <div className="flex gap-2 pt-1">
                      <button onClick={handleLogoutAll} className="h-7 px-3 rounded-lg bg-danger/10 text-danger text-[10px] font-semibold hover:bg-danger/20 transition-all cursor-pointer">
                        Logout All Sessions
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Subscription */}
            <div className="flex items-center justify-between px-3 py-2 rounded-lg hover:bg-white/[0.02] transition-colors group">
              <div className="flex items-center gap-2">
                <Globe size={12} className="text-muted" />
                <span className="text-xs text-muted-foreground group-hover:text-foreground transition-colors">Subscription</span>
              </div>
              <span className="text-[10px] text-primary font-semibold">{subscriptionTier ? `${subscriptionTier.charAt(0).toUpperCase()}${subscriptionTier.slice(1)} Tier` : "Free Tier"}</span>
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}

// ─── SECURITY CARD (NEW) ─────────────────────────────────────
function SecurityCard({ sec, prof, onToggle2FA }: { sec: SecuritySettings | null; prof: any; onToggle2FA: (enabled: boolean) => Promise<void> }) {
  const s = sec || {};
  const p = prof || {};
  const [twoFAStatus, setTwoFAStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");

  const handle2FAToggle = async () => {
    setTwoFAStatus("saving");
    try {
      await onToggle2FA(!s.two_factor_enabled);
      setTwoFAStatus("saved");
      setTimeout(() => setTwoFAStatus("idle"), 2000);
    } catch {
      setTwoFAStatus("error");
      setTimeout(() => setTwoFAStatus("idle"), 3000);
    }
  };

  const items = [
    { label: "Account Status", value: p.email ? "Verified" : "Unverified", color: p.email ? "text-success" : "text-warning" },
    { label: "Login Method", value: "Google / Email" },
    { label: "Last Login", value: s.last_login ? new Date(s.last_login).toLocaleDateString() : "N/A" },
    { label: "Account Created", value: p.created_at ? new Date(p.created_at).toLocaleDateString() : "N/A" },
    { label: "Email Verified", value: s.email_verified ? "Yes" : "No", color: s.email_verified ? "text-success" : "text-muted" },
    { label: "Risk Score", value: (s.risk_score || "low").charAt(0).toUpperCase() + (s.risk_score || "low").slice(1) },
    { label: "Trusted Devices", value: String(s.trusted_devices_count || 0) },
  ];

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.20 }} className="card-insight">
      <Card>
        <CardHeader>
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center">
              <Lock size={16} className="text-primary" />
            </div>
            <div>
              <CardTitle>Security</CardTitle>
              <p className="text-xs text-muted-foreground mt-0.5">Security overview and account status</p>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-1">
            {/* 2FA Toggle */}
            <div className="flex items-center justify-between px-3 py-2 rounded-lg hover:bg-white/[0.02] transition-colors group">
              <div className="flex items-center gap-2">
                <Lock size={12} className="text-muted" />
                <span className="text-xs text-muted-foreground group-hover:text-foreground transition-colors">Two Factor Authentication</span>
              </div>
              <div className="flex items-center gap-2">
                <SaveBadge status={twoFAStatus} />
                <button
                  onClick={handle2FAToggle}
                  className={clsx(
                    "w-10 h-5 rounded-full transition-all relative cursor-pointer shrink-0",
                    s.two_factor_enabled ? "bg-primary" : "bg-white/10"
                  )}
                >
                  <div className={clsx(
                    "w-3.5 h-3.5 rounded-full bg-white absolute top-0.5 transition-all shadow-sm",
                    s.two_factor_enabled ? "left-[22px]" : "left-[2px]"
                  )} />
                </button>
              </div>
            </div>
            {items.map((item) => (
              <div key={item.label} className="flex items-center justify-between px-3 py-2 rounded-lg hover:bg-white/[0.02] transition-colors group">
                <span className="text-xs text-muted-foreground group-hover:text-foreground transition-colors">{item.label}</span>
                <span className={clsx("text-[10px]", item.color || "text-muted")}>{item.value}</span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}

// ─── PORTFOLIO CARD (NEW) ────────────────────────────────────
function PortfolioCard({ pp, onUpdate }: { pp: PortfolioPreferences | null; onUpdate: (key: string, value: any) => Promise<void> }) {
  const [local, setLocal] = useState<PortfolioPreferences | null>(null);
  const [status, setStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [activeField, setActiveField] = useState<string | null>(null);
  const prefs = local || pp;

  const fields: { key: string; label: string; options: { value: string; label: string }[] }[] = [
    { key: "risk_appetite", label: "Risk Appetite", options: [{ value: "conservative", label: "Conservative" }, { value: "moderate", label: "Moderate" }, { value: "aggressive", label: "Aggressive" }] },
    { key: "investment_horizon", label: "Investment Horizon", options: [{ value: "<1 year", label: "<1 Year" }, { value: "1-3 years", label: "1-3 Years" }, { value: "3-5 years", label: "3-5 Years" }, { value: "5+ years", label: "5+ Years" }] },
    { key: "preferred_market", label: "Preferred Market", options: [{ value: "india", label: "Indian" }, { value: "us", label: "US" }, { value: "both", label: "Both" }] },
  ];

  const handleChange = async (key: string, value: string) => {
    const updated = { ...prefs, [key]: value } as PortfolioPreferences;
    setLocal(updated);
    setStatus("saving");
    try {
      await onUpdate(key, value);
      setStatus("saved");
      setTimeout(() => setStatus("idle"), 2000);
    } catch {
      setLocal(null);
      setStatus("error");
      setTimeout(() => setStatus("idle"), 3000);
    }
    setActiveField(null);
  };

  const handleTargetReturn = async (val: number) => {
    const updated = { ...prefs, target_return: val } as PortfolioPreferences;
    setLocal(updated);
    setStatus("saving");
    try {
      await onUpdate("target_return", val);
      setStatus("saved");
      setTimeout(() => setStatus("idle"), 2000);
    } catch {
      setLocal(null);
      setStatus("error");
      setTimeout(() => setStatus("idle"), 3000);
    }
  };

  const handleSector = async (sector: string) => {
    const current = (prefs as any)?.preferred_sectors || [];
    const selected = current.includes(sector);
    const next = selected ? current.filter((s: string) => s !== sector) : [...current, sector];
    const updated = { ...prefs, preferred_sectors: next } as PortfolioPreferences;
    setLocal(updated);
    setStatus("saving");
    try {
      await onUpdate("preferred_sectors", next);
      setStatus("saved");
      setTimeout(() => setStatus("idle"), 2000);
    } catch {
      setLocal(null);
      setStatus("error");
      setTimeout(() => setStatus("idle"), 3000);
    }
  };

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }} className="card-insight">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center">
                <Globe size={16} className="text-primary" />
              </div>
              <div>
                <CardTitle>Portfolio Settings</CardTitle>
                <p className="text-xs text-muted-foreground mt-0.5">Configure your investment preferences</p>
              </div>
            </div>
            <SaveBadge status={status} />
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-1">
            {fields.map((field) => {
              const currentVal = (prefs as any)?.[field.key] || field.options[0].value;
              const currentLabel = field.options.find((o) => o.value === currentVal)?.label || currentVal;
              return (
                <div key={field.key} className="relative">
                  <div
                    onClick={() => setActiveField(activeField === field.key ? null : field.key)}
                    className="flex items-center justify-between px-3 py-2 rounded-lg hover:bg-white/[0.02] transition-colors cursor-pointer group"
                  >
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-muted-foreground group-hover:text-foreground transition-colors">{field.label}</span>
                      <span className="text-[10px] text-muted">{currentLabel}</span>
                    </div>
                    <ChevronRight size={12} className={clsx("text-muted group-hover:text-foreground transition-all", activeField === field.key && "rotate-90")} />
                  </div>
                  <AnimatePresence>
                    {activeField === field.key && (
                      <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
                        <div className="px-3 pb-2 flex flex-wrap gap-1.5">
                          {field.options.map((opt) => (
                            <button
                              key={opt.value}
                              onClick={() => handleChange(field.key, opt.value)}
                              className={clsx(
                                "px-3 py-1.5 rounded-lg text-xs font-medium border transition-all cursor-pointer",
                                currentVal === opt.value
                                  ? "bg-primary/10 border-primary/30 text-primary"
                                  : "bg-white/5 border-border text-muted hover:text-foreground hover:border-primary/20"
                              )}
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
            {/* Target Return */}
            <div className="px-3 py-2 rounded-lg hover:bg-white/[0.02] transition-colors group">
              <span className="text-xs text-muted-foreground group-hover:text-foreground transition-colors block mb-1.5">Target Return %</span>
              <div className="flex items-center gap-3">
                <input
                  type="range"
                  min="1"
                  max="50"
                  value={(prefs as any)?.target_return || 12}
                  onChange={(e) => handleTargetReturn(Number(e.target.value))}
                  className="flex-1 accent-primary h-1.5"
                />
                <span className="text-xs font-semibold text-foreground w-10 text-right">{(prefs as any)?.target_return || 12}%</span>
              </div>
            </div>
            {/* Preferred Sectors */}
            <div className="px-3 py-2 rounded-lg hover:bg-white/[0.02] transition-colors group">
              <span className="text-xs text-muted-foreground group-hover:text-foreground transition-colors block mb-1.5">Preferred Sectors</span>
              <div className="flex flex-wrap gap-1.5">
                {["Technology", "Finance", "Healthcare", "Energy", "Consumer", "Industrial"].map((sector) => {
                  const selected = (prefs as any)?.preferred_sectors?.includes(sector.toLowerCase());
                  return (
                    <button
                      key={sector}
                      onClick={() => handleSector(sector.toLowerCase())}
                      className={clsx(
                        "px-2.5 py-1 rounded-lg text-[10px] font-medium border transition-all cursor-pointer",
                        selected ? "bg-primary/10 border-primary/30 text-primary" : "bg-white/5 border-border text-muted hover:text-foreground"
                      )}
                    >
                      {sector}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}

// ─── MAIN SETTINGS PAGE ──────────────────────────────────────
export default function SettingsPage() {
  const { user: authUser, refreshUser } = useAuth();
  const { preferences, notifications, security, portfolioPreferences, profile, refresh, apiUpdatePreferences, apiUpdateNotifications, apiUpdateSecurity, apiUpdatePortfolioPreferences } = useSettings();
  const [profileModalOpen, setProfileModalOpen] = useState(false);

  useEffect(() => {
    const uid = localStorage.getItem("userId");
    if (!uid && authUser === null) {
      console.log("useSettings: No userId found, redirecting to login");
      window.location.href = "/login";
    }
  }, [authUser]);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const handlePrefUpdate = async (key: keyof UserPreferences, value: any) => {
    await apiUpdatePreferences({ [key]: value } as any);
  };

  const handleNotifToggle = async (key: keyof NotificationSettings, value: boolean) => {
    await apiUpdateNotifications({ [key]: value } as any);
  };

  const handleNotifFrequency = async (freq: string) => {
    await apiUpdateNotifications({ email_digest_frequency: freq } as any);
  };

  const handlePortfolioUpdate = async (key: string, value: any) => {
    await apiUpdatePortfolioPreferences({ [key]: value } as any);
  };

  const handleSecurityUpdate = async (two_factor_enabled: boolean) => {
    await apiUpdateSecurity({ two_factor_enabled } as any);
  };

  return (
    <PageContainer>
      <SectionHeader
        title="Settings"
        description="Configure your terminal preferences"
        icon={<Settings size={20} className="text-primary" />}
      />

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        <ProfileCard onOpenProfile={() => setProfileModalOpen(true)} />
        <PreferencesCard prefs={preferences} onUpdate={handlePrefUpdate} />
        <NotificationsCard notifs={notifications} onToggle={handleNotifToggle} onFrequency={handleNotifFrequency} />
        <AccountCard subscriptionTier={profile?.subscription_tier} />
        <SecurityCard sec={security} prof={profile} onToggle2FA={handleSecurityUpdate} />
        <PortfolioCard pp={portfolioPreferences} onUpdate={handlePortfolioUpdate} />
      </div>

      <Card className="border-danger/20 hover:border-danger/30 mt-6">
        <CardContent>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-danger/10 border border-danger/20 flex items-center justify-center">
                <LogOut size={16} className="text-danger" />
              </div>
              <div>
                <p className="text-sm font-semibold text-foreground">Sign Out</p>
                <p className="text-xs text-muted-foreground">Sign out of your account on this device</p>
              </div>
            </div>
            <ChevronRight size={16} className="text-danger/50" />
          </div>
        </CardContent>
      </Card>

      <ProfileEditModal open={profileModalOpen} onClose={() => setProfileModalOpen(false)} />
    </PageContainer>
  );
}
