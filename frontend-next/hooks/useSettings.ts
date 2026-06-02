"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import {
  apiGetAllSettings,
  apiUpdatePreferences as apiUpdatePrefs,
  apiUpdateNotifications,
  apiUpdateSecurity,
  apiUpdatePortfolioPreferences,
  apiUpdateProfile as apiUpdateProfileSvc,
} from "@/services/settings";
import type {
  AllSettingsResponse,
  UserPreferences,
  NotificationSettings,
  SecuritySettings,
  PortfolioPreferences,
  ProfileSettings,
} from "@/types/settings";

function waitForUserId(maxRetries = 15): Promise<string> {
  return new Promise((resolve, reject) => {
    let tries = 0;
    const check = () => {
      const uid = localStorage.getItem("userId");
      if (uid) return resolve(uid);
      tries++;
      if (tries >= maxRetries) return reject(new Error("User ID not found in localStorage"));
      setTimeout(check, 200);
    };
    check();
  });
}

interface UseSettingsReturn {
  loading: boolean;
  error: string | null;
  preferences: UserPreferences | null;
  notifications: NotificationSettings | null;
  security: SecuritySettings | null;
  portfolioPreferences: PortfolioPreferences | null;
  profile: ProfileSettings | null;
  refresh: () => Promise<void>;
  apiUpdatePreferences: (prefs: Partial<UserPreferences>) => Promise<UserPreferences>;
  apiUpdateNotifications: (notifs: Partial<NotificationSettings>) => Promise<NotificationSettings>;
  apiUpdateSecurity: (sec: Partial<SecuritySettings>) => Promise<SecuritySettings>;
  apiUpdatePortfolioPreferences: (prefs: Partial<PortfolioPreferences>) => Promise<PortfolioPreferences>;
  apiUpdateProfile: (data: Record<string, string>) => Promise<any>;
}

export function useSettings(): UseSettingsReturn {
  const [data, setData] = useState<AllSettingsResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const mountedRef = useRef(true);

  useEffect(() => {
    return () => { mountedRef.current = false; };
  }, []);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const uid = await waitForUserId();
      if (!mountedRef.current) return;

      const result = await apiGetAllSettings();
      if (!mountedRef.current) return;

      if (mountedRef.current) {
        setData(result);
        setError(null);
        setLoading(false);
      }
    } catch (e: any) {
      console.error("[SETTINGS] Error:", e?.message || e);
      if (mountedRef.current) {
        setError(null);
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return {
    loading,
    error,
    preferences: (data?.preferences as UserPreferences) || null,
    notifications: (data?.notifications as NotificationSettings) || null,
    security: (data?.security as SecuritySettings) || null,
    portfolioPreferences: (data?.portfolio_preferences as PortfolioPreferences) || null,
    profile: (data?.profile as ProfileSettings) || null,
    refresh,
    apiUpdatePreferences: useCallback(async (prefs) => {
      const result = await apiUpdatePrefs(prefs);
      setData((prev) => prev ? { ...prev, preferences: result as any } : prev);
      return result;
    }, []),
    apiUpdateNotifications: useCallback(async (notifs) => {
      const result = await apiUpdateNotifications(notifs);
      setData((prev) => prev ? { ...prev, notifications: result as any } : prev);
      return result;
    }, []),
    apiUpdateSecurity: useCallback(async (sec) => {
      const result = await apiUpdateSecurity(sec);
      setData((prev) => prev ? { ...prev, security: result as any } : prev);
      return result;
    }, []),
    apiUpdatePortfolioPreferences: useCallback(async (prefs) => {
      const result = await apiUpdatePortfolioPreferences(prefs);
      setData((prev) => prev ? { ...prev, portfolio_preferences: result as any } : prev);
      return result;
    }, []),
    apiUpdateProfile: useCallback(async (profileData) => {
      const result = await apiUpdateProfileSvc(profileData);
      setData((prev) => prev ? { ...prev, profile: result as any } : prev);
      return result;
    }, []),
  };
}
