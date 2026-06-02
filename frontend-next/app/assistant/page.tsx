"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Bot, User, Send, Sparkles, Brain, TrendingUp, TrendingDown,
  Shield, AlertTriangle, Info, CheckCircle, BarChart3, Activity,
  Gauge, RefreshCw, Zap, X, ChevronRight, Globe, DollarSign,
  Clock, Layers, Lightbulb, Wallet, Target, PieChart, Link,
} from "lucide-react";
import { PageContainer } from "@/components/layout/PageContainer";
import { useAuth } from "@/context/AuthContext";
import { useRouter } from "next/navigation";

type MessageRole = "user" | "assistant" | "system";

interface ChatMessage {
  role: MessageRole;
  content: string;
  timestamp: Date;
  id?: string;
  streaming?: boolean;
}

interface PortfolioContextData {
  total_value?: number;
  holdings_count?: number;
  diversification_score?: number;
  top_holding?: { symbol: string; weight: number };
  total_pnl?: number;
}

interface GoalContextData {
  active_goals: number;
  overall_progress: number;
  total_target: number;
  total_current: number;
  goals: Array<{
    id: string;
    name: string;
    progress_pct: number;
    gap: number;
  }>;
}

interface RiskContextData {
  risk_score: number;
  crash_risk: number;
  health_score: number;
  diversification_score: number;
}

interface TrustContextData {
  trust_score: number;
}

interface AssistantContext {
  profile?: { full_name?: string; risk_profile?: string } | null;
  portfolio_summary?: PortfolioContextData | null;
  goals_summary?: GoalContextData | null;
  risk_summary?: RiskContextData | null;
  trust_summary?: TrustContextData | null;
}

const QUICK_ACTIONS = [
  { label: "Analyze My Portfolio", icon: BarChart3, prompt: "Analyze my portfolio and give me a full health check" },
  { label: "Risk Profile", icon: Shield, prompt: "What is the risk profile of my portfolio?" },
  { label: "Goal Progress", icon: Target, prompt: "Am I on track to reach my financial goals?" },
  { label: "Diversification", icon: PieChart, prompt: "How diversified is my portfolio? What should I change?" },
  { label: "Market Outlook", icon: Globe, prompt: "What is the current market outlook and sentiment?" },
  { label: "Top Holdings", icon: Wallet, prompt: "Which stock contributes most to my portfolio?" },
];

function formatTime(date: Date): string {
  return date.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
}

function formatCurrency(value: number): string {
  if (!value || value <= 0) return "--";
  if (value >= 1_00_00_000) return "\u20B9" + (value / 1_00_00_000).toFixed(1) + "Cr";
  if (value >= 1_00_000) return "\u20B9" + (value / 1_00_000).toFixed(1) + "L";
  if (value >= 1_000) return "\u20B9" + (value / 1_000).toFixed(1) + "K";
  return "\u20B9" + value.toFixed(0);
}

function stripBold(text: string): string {
  return text.split("**").join("");
}

function stripBoldInline(text: string): string {
  return text.replace(new RegExp("\\*\\*(.*?)\\*\\*", "g"), "$1");
}

function formatInlineMarkdown(text: string): string {
  const boldReplaced = text.replace(new RegExp("\\*\\*(.*?)\\*\\*", "g"), '<strong class="text-foreground font-semibold">$1</strong>');
  return boldReplaced.replace(new RegExp("`(.*?)`", "g"), '<code class="text-cyan-400 bg-cyan-500/10 px-1 rounded text-xs font-mono">$1</code>');
}

function MarkdownContent({ content }: { content: string }) {
  const lines = content.split("\n");
  const elements: React.ReactNode[] = [];
  let inTable = false;
  let tableRows: React.ReactNode[] = [];
  let tableKey = 0;
  const rowPattern = new RegExp("^\\| ");

  lines.forEach((line, idx) => {
    if (rowPattern.test(line) && line.endsWith(" |")) {
      inTable = true;
      const cells = line.split("|").filter(Boolean).map((c) => c.trim());
      const isHeader = new RegExp("^\\|---").test(lines[idx + 1] ?? "");
      const Tag = isHeader ? "th" : "td";
      tableRows.push(
        <tr key={idx}>
          {cells.map((cell, ci) => (
            <Tag key={ci} className="text-xs px-3 py-1.5 text-left border-b border-border/30">
              {stripBoldInline(cell)}
            </Tag>
          ))}
        </tr>
      );
      return;
    }
    if (inTable && !line.startsWith("|")) {
      inTable = false;
      elements.push(
        <div key={"table-" + (tableKey++)} className="overflow-x-auto my-2">
          <table className="w-full border border-border/30 rounded-lg overflow-hidden">
            <tbody>{tableRows}</tbody>
          </table>
        </div>
      );
      tableRows = [];
    }

    const processed = formatInlineMarkdown(line);

    if (line.startsWith("## ")) {
      elements.push(
        <h2 key={idx} className="text-base font-bold text-foreground mt-4 mb-2">
          {line.replace("## ", "")}
        </h2>
      );
    } else if (line.startsWith("**")) {
      elements.push(
        <p key={idx} className="text-sm font-semibold text-foreground mt-3 mb-1">
          {stripBold(line)}
        </p>
      );
    } else if (line.startsWith("- ") || line.startsWith("  - ")) {
      const indent = line.startsWith("  - ") ? "ml-4" : "";
      const dashPattern = new RegExp("^- ");
      const dashIndentPattern = new RegExp("^  - ");
      elements.push(
        <div key={idx} className={"flex items-start gap-2 text-sm text-foreground/90 " + indent}>
          <span className="text-cyan-400 mt-1.5 shrink-0">
            <ChevronRight className="w-3 h-3" />
          </span>
          <span dangerouslySetInnerHTML={{ __html: processed.replace(dashPattern, "").replace(dashIndentPattern, "") }} />
        </div>
      );
    } else if (line.trim() === "") {
      elements.push(<div key={idx} className="h-2" />);
    } else {
      elements.push(
        <p key={idx} className="text-sm text-foreground/90 leading-relaxed" dangerouslySetInnerHTML={{ __html: processed }} />
      );
    }
  });

  if (inTable && tableRows.length > 0) {
    elements.push(
      <div key={"table-" + (tableKey++)} className="overflow-x-auto my-2">
        <table className="w-full border border-border/30 rounded-lg overflow-hidden">
          <tbody>{tableRows}</tbody>
        </table>
      </div>
    );
  }

  return <div className="space-y-0.5">{elements}</div>;
}

function TypingIndicator() {
  return (
    <div className="flex items-center gap-2 px-4 py-3">
      <div className="flex gap-1">
        <span className="w-2 h-2 rounded-full bg-cyan-400/60 animate-bounce" style={{ animationDelay: "0ms" }} />
        <span className="w-2 h-2 rounded-full bg-cyan-400/60 animate-bounce" style={{ animationDelay: "150ms" }} />
        <span className="w-2 h-2 rounded-full bg-cyan-400/60 animate-bounce" style={{ animationDelay: "300ms" }} />
      </div>
      <span className="text-[10px] text-muted-foreground uppercase tracking-wider">AI thinking</span>
    </div>
  );
}

function SuggestionChip({ label, icon: Icon, onClick }: { label: string; icon: React.ComponentType<{ className?: string }>; onClick: () => void }) {
  return (
    <motion.button
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      onClick={onClick}
      className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-card/50 border border-border/50 text-[10px] font-medium text-muted-foreground hover:text-foreground hover:border-cyan-500/30 hover:bg-cyan-500/5 transition-all whitespace-nowrap shrink-0"
    >
      <Icon className="w-3 h-3 text-cyan-400" />
      {label}
    </motion.button>
  );
}

function ContextMetricCard({
  label,
  value,
  icon: Icon,
  color,
  href,
  subtitle,
}: {
  label: string;
  value: string;
  icon: React.ComponentType<{ className?: string }>;
  color: string;
  href: string;
  subtitle?: string;
}) {
  const router = useRouter();
  return (
    <motion.button
      whileHover={{ scale: 1.03 }}
      whileTap={{ scale: 0.97 }}
      onClick={() => router.push(href)}
      className="flex items-center gap-2.5 px-3 py-2 rounded-lg bg-card/60 border border-border/40 hover:border-cyan-500/30 hover:bg-cyan-500/5 transition-all text-left group"
    >
      <div className={"w-8 h-8 rounded-lg " + color.replace("text-", "bg-") + "/10 flex items-center justify-center shrink-0"}>
        <Icon className={"w-4 h-4 " + color} />
      </div>
      <div className="min-w-0">
        <div className="flex items-center gap-1.5">
          <span className={"text-sm font-bold font-mono " + color}>{value}</span>
          <Link className="w-2.5 h-2.5 text-muted-foreground/40 group-hover:text-cyan-400/60 transition-colors" />
        </div>
        <div className="text-[9px] text-muted-foreground uppercase tracking-wider">{label}</div>
        {subtitle && <div className="text-[9px] text-muted-foreground/60">{subtitle}</div>}
      </div>
    </motion.button>
  );
}

export default function AssistantPage() {
  const { user } = useAuth();
  const userId = user?.id;
  const router = useRouter();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [initialLoading, setInitialLoading] = useState(true);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [assistantContext, setAssistantContext] = useState<AssistantContext | null>(null);
  const [contextLoading, setContextLoading] = useState(true);
  const messagesContainerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Load conversation history + context on mount
  useEffect(() => {
    if (!userId) {
      setInitialLoading(false);
      return;
    }

    async function loadInitialData() {
      setContextLoading(true);

      // Load conversation history
      try {
        const res = await fetch("http://localhost:8000/conversations/" + userId + "?limit=50");
        if (res.ok) {
          const data = await res.json();
          if (data?.data?.length > 0) {
            const loaded: ChatMessage[] = data.data.map((m: any) => ({
              role: m.role as MessageRole,
              content: m.content || "",
              timestamp: new Date(m.created_at || Date.now()),
              id: m.id,
            }));
            setMessages(loaded);
          } else {
            setMessages([{
              role: "assistant" as MessageRole,
              content: "I'm your AI wealth management copilot. Ask me about your portfolio, risk, goals, or market insights \u2014 I'll use your actual data to give you personalized answers.",
              timestamp: new Date(),
            }]);
          }
        } else {
          setMessages([{
            role: "assistant" as MessageRole,
            content: "I'm your AI wealth management copilot. How can I help you today?",
            timestamp: new Date(),
          }]);
        }
      } catch {
        setMessages([{
          role: "assistant" as MessageRole,
          content: "I'm your AI wealth management copilot. How can I help you today?",
          timestamp: new Date(),
        }]);
      }

      // Load assistant context (portfolio, goals, risk, trust)
      try {
        const ctxRes = await fetch("http://localhost:8000/assistant/context/" + userId);
        if (ctxRes.ok) {
          const ctxData = await ctxRes.json();
          if (ctxData?.success && ctxData?.data) {
            setAssistantContext(ctxData.data);
          }
        }
      } catch {
        // Non-critical — sidebar shows fallback
      }

      setContextLoading(false);
      setInitialLoading(false);
    }

    loadInitialData();
  }, [userId]);

  const scrollToBottom = useCallback(() => {
    const el = messagesContainerRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, loading, scrollToBottom]);

  // Refresh context after sending a message (data may have changed)
  async function refreshContext() {
    if (!userId) return;
    try {
      const res = await fetch("http://localhost:8000/assistant/context/" + userId);
      if (res.ok) {
        const data = await res.json();
        if (data?.success && data?.data) {
          setAssistantContext(data.data);
        }
      }
    } catch {
      // silent
    }
  }

  async function sendMessage(text: string) {
    if (!text.trim() || loading || !userId) return;

    const userMsg: ChatMessage = { role: "user", content: text, timestamp: new Date() };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setLoading(true);

    setMessages((prev) => [
      ...prev,
      { role: "assistant", content: "", timestamp: new Date(), streaming: true },
    ]);

    try {
      // Try streaming first
      const res = await fetch("http://localhost:8000/assistant/chat/stream", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text, user_id: userId }),
      });

      if (!res.ok) {
        // Fallback to non-streaming
        const altRes = await fetch("http://localhost:8000/assistant/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ message: text, user_id: userId }),
        });
        if (!altRes.ok) throw new Error("API error");
        const data = await altRes.json();
        setMessages((prev) => {
          const copy = [...prev];
          const last = copy[copy.length - 1];
          if (last && last.streaming) {
            copy[copy.length - 1] = { ...last, content: data.reply || "I couldn't process that request.", streaming: false };
          }
          return copy;
        });
        setLoading(false);
        refreshContext();
        return;
      }

      const reader = res.body?.getReader();
      const decoder = new TextDecoder();
      let accumulated = "";

      if (reader) {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          const chunk = decoder.decode(value, { stream: true });
          const lines = chunk.split("\n\n");

          for (const line of lines) {
            if (line.startsWith("data: ")) {
              try {
                const data = JSON.parse(line.slice(6));
                if (data.done) break;
                if (data.token) {
                  accumulated += data.token;
                  setMessages((prev) => {
                    const copy = [...prev];
                    const last = copy[copy.length - 1];
                    if (last && last.streaming) {
                      copy[copy.length - 1] = { ...last, content: accumulated };
                    }
                    return copy;
                  });
                }
              } catch {
                // skip malformed JSON
              }
            }
          }
        }
      }

      setMessages((prev) => {
        const copy = [...prev];
        const last = copy[copy.length - 1];
        if (last && last.streaming) {
          if (!last.content.trim()) {
            copy[copy.length - 1] = { ...last, content: "I couldn't process that request.", streaming: false };
          } else {
            copy[copy.length - 1] = { ...last, streaming: false };
          }
        }
        return copy;
      });
    } catch {
      setMessages((prev) => {
        const copy = [...prev];
        const last = copy[copy.length - 1];
        if (last && last.streaming) {
          copy[copy.length - 1] = {
            ...last,
            content: "I'm having trouble connecting to the backend. Please make sure the server is running on port 8000.",
            streaming: false,
          };
        }
        return copy;
      });
    } finally {
      setLoading(false);
      refreshContext();
    }
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage(input);
    }
  }

  const [showSuggestions, setShowSuggestions] = useState(true);

  async function clearChat() {
    setMessages([{
      role: "assistant",
      content: "I'm your AI wealth management copilot. Ask me about your portfolio, risk, goals, or market insights \u2014 I'll use your actual data to give you personalized answers.",
      timestamp: new Date(),
    }]);
    setShowSuggestions(true);
  }

  useEffect(() => {
    if (messages.length > 2) {
      setShowSuggestions(false);
    }
  }, [messages.length]);

  if (!userId) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center p-8">
          <Brain className="w-16 h-16 text-muted-foreground/30 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-foreground mb-2">Sign In Required</h2>
          <p className="text-sm text-muted-foreground">Please log in to use the AI Wealth Copilot.</p>
        </div>
      </div>
    );
  }

  // Build sidebar metrics from real context data
  const pf = assistantContext?.portfolio_summary;
  const goals = assistantContext?.goals_summary;
  const risk = assistantContext?.risk_summary;
  const trust = assistantContext?.trust_summary;
  const profile = assistantContext?.profile;

  const sidebarCards: Array<{
    title: string;
    icon: React.ComponentType<{ className?: string }>;
    value: string;
    color: string;
    subtitle: string;
    href: string;
    barWidth?: number;
  }> = [];

  if (pf) {
    sidebarCards.push({
      title: "Portfolio Value",
      icon: Wallet,
      value: formatCurrency(pf.total_value || 0),
      color: "text-emerald-400",
      subtitle: (pf.holdings_count || 0) + " holdings",
      href: "/portfolio",
      barWidth: pf.total_value ? Math.max(5, Math.min(100, pf.total_value / 100000)) : 10,
    });
  } else {
    sidebarCards.push({
      title: "Portfolio",
      icon: Wallet,
      value: "No data",
      color: "text-muted-foreground",
      subtitle: "Upload holdings",
      href: "/portfolio",
      barWidth: 10,
    });
  }

  if (risk) {
    const rs = risk.risk_score;
    const color = rs != null ? (rs <= 35 ? "text-emerald-400" : rs <= 60 ? "text-amber-400" : "text-red-400") : "text-muted-foreground";
    sidebarCards.push({
      title: "Risk Score",
      icon: Shield,
      value: risk.risk_score != null ? risk.risk_score + "/100" : "N/A",
      color,
      subtitle: risk.health_score != null ? "Health " + risk.health_score + "/100" : "",
      href: "/risk",
      barWidth: risk.risk_score != null ? Math.max(5, Math.min(100, 100 - risk.risk_score)) : 10,
    });
  } else {
    sidebarCards.push({
      title: "Risk Score",
      icon: Shield,
      value: "N/A",
      color: "text-muted-foreground",
      subtitle: "Run analysis",
      href: "/risk",
      barWidth: 10,
    });
  }

  if (trust) {
    const ts = trust.trust_score;
    const color = ts != null ? (ts >= 70 ? "text-emerald-400" : ts >= 40 ? "text-amber-400" : "text-red-400") : "text-muted-foreground";
    sidebarCards.push({
      title: "Trust Score",
      icon: CheckCircle,
      value: trust.trust_score != null ? trust.trust_score + "/100" : "N/A",
      color,
      subtitle: "Portfolio quality",
      href: "/trust",
      barWidth: trust.trust_score ? Math.max(5, Math.min(100, trust.trust_score)) : 10,
    });
  } else {
    sidebarCards.push({
      title: "Trust Score",
      icon: CheckCircle,
      value: "N/A",
      color: "text-muted-foreground",
      subtitle: "Run analysis",
      href: "/trust",
      barWidth: 10,
    });
  }

  if (goals) {
    sidebarCards.push({
      title: "Active Goals",
      icon: Target,
      value: "" + goals.active_goals,
      color: "text-purple-400",
      subtitle: goals.overall_progress + "% progress",
      href: "/goals",
      barWidth: goals.overall_progress,
    });
  } else {
    sidebarCards.push({
      title: "Goals",
      icon: Target,
      value: "0",
      color: "text-muted-foreground",
      subtitle: "Set goals",
      href: "/goals",
      barWidth: 10,
    });
  }

  if (pf?.top_holding) {
    sidebarCards.push({
      title: "Top Holding",
      icon: TrendingUp,
      value: "" + pf.top_holding.symbol,
      color: "text-cyan-400",
      subtitle: pf.top_holding.weight + "% of portfolio",
      href: "/portfolio",
      barWidth: pf.top_holding.weight ? Math.max(5, Math.min(100, pf.top_holding.weight)) : 10,
    });
  }

  return (
    <div className="flex-1 min-h-0 overflow-hidden flex flex-col bg-background px-2 lg:px-3 gap-2">
      {/* Header — compact */}
      <motion.div
        initial={{ opacity: 0, y: -4 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-center justify-between shrink-0 pt-2 lg:pt-3"
      >
        <div className="flex items-center gap-2.5">
          <div className="relative">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-500/20 via-cyan-500/20 to-emerald-500/20 border border-purple-500/20 flex items-center justify-center">
              <Brain className="w-5 h-5 text-purple-400" />
            </div>
            <div className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5">
              <span className="absolute inset-0 rounded-full bg-emerald-400 animate-ping opacity-40" />
              <span className="absolute inset-0.5 rounded-full bg-emerald-400" />
            </div>
          </div>
          <div>
            <h1 className="text-lg lg:text-xl font-bold text-foreground tracking-tight">AI Wealth Copilot</h1>
            <p className="text-xs text-muted-foreground">
              {(profile?.full_name ? profile.full_name + "'s " : "") + "Portfolio-aware wealth assistant"}
            </p>
          </div>
        </div>
        <button
          onClick={clearChat}
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-card border border-border text-[10px] text-muted-foreground hover:text-foreground transition-all"
        >
          <RefreshCw className="w-3 h-3" />
          New Chat
        </button>
      </motion.div>

      <div className="flex-1 min-h-0 flex gap-3 overflow-hidden px-2 lg:px-3">
        {/* Main Chat Area */}
        <div className="flex-1 min-w-0 flex flex-col min-h-0">
          <div className="flex-1 min-h-0 flex flex-col rounded-xl border border-border bg-card/40 backdrop-blur-sm overflow-hidden">
            {/* Messages */}
            <div ref={messagesContainerRef} className="flex-1 overflow-y-auto min-h-0 p-3 lg:p-4 space-y-3">
              {initialLoading ? (
                <div className="flex items-center justify-center h-full">
                  <div className="flex flex-col items-center gap-3">
                    <RefreshCw className="w-6 h-6 text-cyan-400 animate-spin" />
                    <span className="text-xs text-muted-foreground">Loading conversation...</span>
                  </div>
                </div>
              ) : (
                <AnimatePresence>
                  {messages.map((msg, i) => (
                    <motion.div
                      key={msg.id || i}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.3 }}
                      className={"flex " + (msg.role === "user" ? "justify-end" : "justify-start")}
                    >
                      <div className={"flex gap-3 max-w-[85%] lg:max-w-[75%] " + (msg.role === "user" ? "flex-row-reverse" : "")}>
                        <div className={"w-8 h-8 rounded-xl flex items-center justify-center shrink-0 " + (
                          msg.role === "assistant"
                            ? "bg-gradient-to-br from-purple-500/20 to-cyan-500/20 border border-purple-500/20"
                            : "bg-card border border-border"
                        )}>
                          {msg.role === "assistant"
                            ? <Bot size={14} className="text-purple-400" />
                            : <User size={14} className="text-muted-foreground" />
                          }
                        </div>
                        <div>
                          <div className={"rounded-2xl px-4 py-3 " + (
                            msg.role === "assistant"
                              ? "bg-deep border border-border/50"
                              : "bg-gradient-to-r from-cyan-500/10 to-purple-500/10 border border-cyan-500/20"
                          )}>
                            {msg.role === "assistant" ? (
                              msg.streaming ? (
                                <div className="flex items-center gap-2">
                                  <span className="text-sm text-foreground/90 whitespace-pre-wrap">{msg.content}</span>
                                  {msg.content && <span className="w-1.5 h-4 bg-cyan-400 animate-pulse rounded-sm shrink-0" />}
                                </div>
                              ) : msg.content ? (
                                <MarkdownContent content={msg.content} />
                              ) : (
                                <TypingIndicator />
                              )
                            ) : (
                              <p className="text-sm text-foreground leading-relaxed whitespace-pre-wrap">{msg.content}</p>
                            )}
                          </div>
                          {!msg.streaming && (
                            <p className="text-[10px] text-muted-foreground mt-1 px-1">{formatTime(msg.timestamp)}</p>
                          )}
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </AnimatePresence>
              )}

              {loading && !messages[messages.length - 1]?.streaming && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex justify-start">
                  <div className="flex gap-3">
                    <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-purple-500/20 to-cyan-500/20 border border-purple-500/20 flex items-center justify-center">
                      <Bot size={14} className="text-purple-400" />
                    </div>
                    <div className="rounded-2xl bg-deep border border-border/50">
                      <TypingIndicator />
                    </div>
                  </div>
                </motion.div>
              )}
            </div>

            {/* Smart Starter Prompts */}
            {showSuggestions && messages.length <= 2 && (
              <div className="shrink-0 px-3 pb-1">
                <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
                  {QUICK_ACTIONS.map((action, i) => (
                    <SuggestionChip
                      key={i}
                      label={action.label}
                      icon={action.icon}
                      onClick={() => {
                        setShowSuggestions(false);
                        sendMessage(action.prompt);
                      }}
                    />
                  ))}
                </div>
              </div>
            )}

            {/* Portfolio Context Panel */}
            {!contextLoading && !initialLoading && (
              <div className="shrink-0 px-3 pt-1.5 pb-0.5 border-t border-border/30">
                <div className="flex gap-1.5 overflow-x-auto pb-1 no-scrollbar">
                  {/* Portfolio Value — only if > 0 */}
                  {pf?.total_value != null && pf.total_value > 0 ? (
                    <ContextMetricCard
                      label="Portfolio Value"
                      value={formatCurrency(pf.total_value)}
                      icon={Wallet}
                      color="text-emerald-400"
                      href="/portfolio"
                      subtitle={pf.holdings_count ? pf.holdings_count + " holdings" : undefined}
                    />
                  ) : null}

                  {/* Risk Score — only if > 0 */}
                  {risk?.risk_score != null && risk.risk_score > 0 ? (
                    <ContextMetricCard
                      label="Risk Score"
                      value={"" + risk.risk_score}
                      icon={Shield}
                      color={risk.risk_score <= 35 ? "text-emerald-400" : risk.risk_score <= 60 ? "text-amber-400" : "text-red-400"}
                      href="/risk"
                      subtitle="/100"
                    />
                  ) : null}

                  {/* Trust Score — only if > 0 */}
                  {trust?.trust_score != null && trust.trust_score > 0 ? (
                    <ContextMetricCard
                      label="Trust Score"
                      value={"" + trust.trust_score}
                      icon={CheckCircle}
                      color={trust.trust_score >= 70 ? "text-emerald-400" : trust.trust_score >= 40 ? "text-amber-400" : "text-red-400"}
                      href="/trust"
                      subtitle="/100"
                    />
                  ) : null}

                  {/* Active Goals */}
                  {goals && goals.active_goals > 0 ? (
                    <ContextMetricCard
                      label="Active Goals"
                      value={"" + goals.active_goals}
                      icon={Target}
                      color="text-purple-400"
                      href="/goals"
                      subtitle={goals.overall_progress + "% progress"}
                    />
                  ) : null}

                  {/* Top Holding — only if weight > 0 */}
                  {pf?.top_holding && (pf.top_holding.weight || 0) > 0 ? (
                    <ContextMetricCard
                      label="Top Holding"
                      value={pf.top_holding.symbol}
                      icon={TrendingUp}
                      color="text-cyan-400"
                      href="/portfolio"
                      subtitle={pf.top_holding.weight + "%"}
                    />
                  ) : null}

                  {/* P&L — only if non-zero */}
                  {pf?.total_pnl != null && pf.total_pnl !== 0 ? (
                    <ContextMetricCard
                      label={pf.total_pnl >= 0 ? "Profit" : "Loss"}
                      value={formatCurrency(Math.abs(pf.total_pnl))}
                      icon={pf.total_pnl >= 0 ? TrendingUp : TrendingDown}
                      color={pf.total_pnl >= 0 ? "text-emerald-400" : "text-red-400"}
                      href="/portfolio"
                    />
                  ) : null}
                </div>
              </div>
            )}

            {/* Input */}
            <div className="shrink-0 px-3 py-2.5 border-t border-border/50 bg-deep/50">
              <div className="flex items-center gap-3">
                <div className="flex-1 relative">
                  <input
                    ref={inputRef}
                    type="text"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder="Ask about your portfolio, goals, stocks, or risk..."
                    className="w-full h-11 bg-card border border-border rounded-xl px-4 pr-10 text-sm text-foreground placeholder-muted-foreground outline-none focus:border-cyan-500/30 focus:ring-1 focus:ring-cyan-500/10 transition-all"
                    disabled={loading}
                  />
                </div>
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => sendMessage(input)}
                  disabled={!input.trim() || loading}
                  className="w-11 h-11 rounded-xl bg-gradient-to-r from-cyan-500/20 to-purple-500/20 border border-cyan-500/30 flex items-center justify-center hover:from-cyan-500/30 hover:to-purple-500/30 transition-all disabled:opacity-30 disabled:cursor-not-allowed shrink-0"
                >
                  {loading ? (
                    <RefreshCw className="w-4 h-4 text-cyan-400 animate-spin" />
                  ) : (
                    <Send className="w-4 h-4 text-cyan-400" />
                  )}
                </motion.button>
              </div>
            </div>
          </div>
        </div>

        {/* Right Sidebar with Real Data */}
        <div className="hidden lg:flex flex-col w-64 gap-3 overflow-y-auto shrink-0">
          {sidebarCards.map((card, i) => (
            <motion.button
              key={i}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.3, delay: i * 0.05 }}
              onClick={() => router.push(card.href)}
              className="rounded-xl border border-border/50 bg-card/30 backdrop-blur-sm p-4 text-left hover:border-cyan-500/30 hover:bg-card/50 transition-all group"
            >
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <card.icon className={"w-4 h-4 " + card.color} />
                  <span className="text-xs font-medium text-muted-foreground">{card.title}</span>
                </div>
                <Link className="w-2.5 h-2.5 text-muted-foreground/30 group-hover:text-cyan-400/60 transition-colors" />
              </div>
              <div className="w-full h-1.5 rounded-full bg-deep overflow-hidden">
                <motion.div
                  className={"h-full rounded-full " + card.color.replace("text-", "bg-")}
                  initial={{ width: 0 }}
                  animate={{ width: (card.barWidth || 100) + "%" }}
                  transition={{ duration: 1, delay: i * 0.1 }}
                />
              </div>
              <p className="text-xs font-bold font-mono text-foreground mt-2">{card.value}</p>
              <p className="text-[10px] text-muted-foreground mt-0.5">{card.subtitle}</p>
            </motion.button>
          ))}

          {/* Capabilities */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.3, delay: 0.2 }}
            className="rounded-xl border border-border/50 bg-card/30 backdrop-blur-sm p-4"
          >
            <h4 className="text-xs font-semibold text-foreground mb-3 flex items-center gap-2">
              <Zap className="w-3 h-3 text-amber-400" />
              Capabilities
            </h4>
            <div className="space-y-2">
              {[
                { label: "Portfolio Analysis", icon: BarChart3 },
                { label: "Goal Tracking", icon: Target },
                { label: "Risk Assessment", icon: Shield },
                { label: "Trust Analysis", icon: CheckCircle },
                { label: "Stock Analysis", icon: TrendingUp },
                { label: "Market Sentiment", icon: Globe },
              ].map((cap, i) => (
                <div key={i} className="flex items-center gap-2 text-[10px] text-muted-foreground">
                  <cap.icon className="w-3 h-3 text-cyan-400/70" />
                  {cap.label}
                </div>
              ))}
            </div>
          </motion.div>

          {/* Quick Tips */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.3, delay: 0.25 }}
            className="rounded-xl border border-border/50 bg-gradient-to-br from-cyan-500/5 to-purple-500/5 p-4"
          >
            <div className="flex items-center gap-2 mb-2">
              <Lightbulb className="w-3.5 h-3.5 text-amber-400" />
              <span className="text-xs font-semibold text-foreground">Pro Tip</span>
            </div>
            <p className="text-[10px] text-muted-foreground leading-relaxed">
              Just ask naturally. Try "Analyze my portfolio", "What is my risk profile?", or "Am I on track for retirement?".
            </p>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
