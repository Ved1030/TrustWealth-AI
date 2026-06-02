"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { useAuth } from "@/context/AuthContext";
import type {
  DoctorContext,
  DoctorChatResponse,
  DoctorChatMessage,
  DoctorSnapshot,
  DoctorActionCenter,
} from "@/types/doctor";
import {
  apiGetDoctorContext,
  apiDoctorChat,
  apiGetDoctorHistory,
  apiClearDoctorHistory,
  apiQuickHealth,
} from "@/services/doctor";

export function usePortfolioDoctor() {
  const { user } = useAuth();
  const userId = String(user?.id || "");

  // Main state
  const [context, setContext] = useState<DoctorContext | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Chat state
  const [chatMessage, setChatMessage] = useState("");
  const [chatLoading, setChatLoading] = useState(false);
  const [chatHistory, setChatHistory] = useState<DoctorChatMessage[]>([]);
  const [lastChatResponse, setLastChatResponse] = useState<DoctorChatResponse | null>(null);

  const loadedRef = useRef(false);

  // ══ Load context ══
  const refresh = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    setError(null);
    try {
      const ctx = await apiGetDoctorContext(userId);
      setContext(ctx);
    } catch (e: any) {
      setError(e?.message || "Failed to load doctor data");
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    if (!userId || loadedRef.current) return;
    loadedRef.current = true;
    refresh();
  }, [userId, refresh]);

  // ══ Quick Health (lightweight) ══
  const loadQuickHealth = useCallback(async () => {
    if (!userId) return null;
    try {
      return await apiQuickHealth(userId);
    } catch {
      return null;
    }
  }, [userId]);

  // ══ Chat ══
  const sendChatMessage = useCallback(
    async (message: string) => {
      if (!userId || !message.trim()) return;

      setChatLoading(true);
      const userMsg: DoctorChatMessage = {
        role: "user",
        content: message,
        timestamp: new Date().toISOString(),
      };
      setChatHistory((prev) => [...prev, userMsg]);
      setChatMessage("");

      try {
        const response = await apiDoctorChat(userId, message);
        setLastChatResponse(response);

        if (response.success && !response.insufficient_data) {
          const assistantMsg: DoctorChatMessage = {
            role: "assistant",
            content: response.ui?.summary || response.text,
            specialist: response.specialist_label,
            ui: response.ui,
            timestamp: new Date().toISOString(),
          };
          setChatHistory((prev) => [...prev, assistantMsg]);
        } else {
          const errorMsg: DoctorChatMessage = {
            role: "assistant",
            content: response.error || "Insufficient data available to provide a reliable answer.",
            timestamp: new Date().toISOString(),
          };
          setChatHistory((prev) => [...prev, errorMsg]);
        }
      } catch (e: any) {
        const errMsg: DoctorChatMessage = {
          role: "assistant",
          content: e?.message || "Failed to get response from AI Doctor.",
          timestamp: new Date().toISOString(),
        };
        setChatHistory((prev) => [...prev, errMsg]);
      } finally {
        setChatLoading(false);
      }
    },
    [userId]
  );

  // ══ Clear Chat ══
  const clearChat = useCallback(async () => {
    if (!userId) return;
    try {
      await apiClearDoctorHistory(userId);
      setChatHistory([]);
      setLastChatResponse(null);
    } catch {
      // silent
    }
  }, [userId]);

  // ══ Derived data ══
  const scores = context?.scores || {
    health_score: 0,
    risk_score: 0,
    diversification_score: 0,
    crash_survival_score: 0,
    goal_readiness_score: 0,
    financial_freedom_score: 0,
  };

  const grade = context?.grade || "C";
  const portfolioSummary = context?.portfolio_summary;
  const goalSummary = context?.goal_summary;
  const riskSummary = context?.risk_summary;
  const wealthSummary = context?.wealth_summary;
  const confidence = context?.confidence;
  const actionCenter: DoctorActionCenter = context?.action_center || {
    priority_actions: [],
    quick_wins: [],
    long_term_improvements: [],
    risk_warnings: [],
  };
  const snapshot: DoctorSnapshot | null = context?.snapshot || null;
  const specialists = context?.specialists || [];

  return {
    // Core data
    context,
    scores,
    grade,
    portfolioSummary,
    goalSummary,
    riskSummary,
    wealthSummary,
    confidence,
    actionCenter,
    snapshot,
    specialists,

    // Loading state
    loading,
    error,

    // Actions
    refresh,
    loadQuickHealth,
    regenerate: refresh, // same as refresh now

    // Chat
    chatMessage,
    chatLoading,
    chatHistory,
    lastChatResponse,
    setChatMessage,
    sendChatMessage,
    clearChat,
  };
}
