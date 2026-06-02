import api from "./api";
import type {
  UserPreferences,
  NotificationSettings,
  SecuritySettings,
  PortfolioPreferences,
  AllSettingsResponse,
  SessionInfo,
} from "@/types/settings";

function getUserId(): string {
  return localStorage.getItem("userId") || "";
}

export async function apiGetAllSettings(): Promise<AllSettingsResponse> {
  const userId = getUserId();
  console.log("apiGetAllSettings: userId=", userId);
  if (!userId) throw new Error("Not authenticated");
  const resp: any = await api.get(`/settings/${userId}/all`);
  console.log("apiGetAllSettings: response=", JSON.stringify(resp).slice(0, 300));
  if (resp?.success === false) {
    throw new Error(resp.error || "Backend returned error");
  }
  return resp?.data || {};
}

// PREFERENCES

export async function apiGetPreferences(): Promise<UserPreferences> {
  const userId = getUserId();
  console.log("apiGetPreferences: userId=", userId);
  const resp: any = await api.get(`/settings/${userId}/preferences`);
  return resp?.data || {};
}

export async function apiUpdatePreferences(prefs: Partial<UserPreferences>): Promise<UserPreferences> {
  const userId = getUserId();
  console.log("apiUpdatePreferences: userId=", userId, "prefs=", JSON.stringify(prefs));
  const resp: any = await api.patch(`/settings/${userId}/preferences`, prefs);
  return resp?.data || {};
}

// PROFILE

export async function apiUpdateProfile(data: Record<string, string>): Promise<any> {
  const userId = getUserId();
  console.log("apiUpdateProfile: userId=", userId, "data=", JSON.stringify(data));
  const resp: any = await api.patch(`/settings/${userId}/profile`, data);
  return resp?.data || {};
}

// NOTIFICATIONS

export async function apiGetNotifications(): Promise<NotificationSettings> {
  const userId = getUserId();
  console.log("apiGetNotifications: userId=", userId);
  const resp: any = await api.get(`/settings/${userId}/notifications`);
  return resp?.data || {};
}

export async function apiUpdateNotifications(notifs: Partial<NotificationSettings>): Promise<NotificationSettings> {
  const userId = getUserId();
  console.log("apiUpdateNotifications: userId=", userId, "notifs=", JSON.stringify(notifs));
  const resp: any = await api.patch(`/settings/${userId}/notifications`, notifs);
  return resp?.data || {};
}

// SECURITY

export async function apiGetSecurity(): Promise<SecuritySettings> {
  const userId = getUserId();
  console.log("apiGetSecurity: userId=", userId);
  const resp: any = await api.get(`/settings/${userId}/security`);
  return resp?.data || {};
}

export async function apiUpdateSecurity(sec: Partial<SecuritySettings>): Promise<SecuritySettings> {
  const userId = getUserId();
  console.log("apiUpdateSecurity: userId=", userId, "sec=", JSON.stringify(sec));
  const resp: any = await api.patch(`/settings/${userId}/security`, sec);
  return resp?.data || {};
}

// PORTFOLIO PREFERENCES

export async function apiGetPortfolioPreferences(): Promise<PortfolioPreferences> {
  const userId = getUserId();
  console.log("apiGetPortfolioPreferences: userId=", userId);
  const resp: any = await api.get(`/settings/${userId}/portfolio-preferences`);
  return resp?.data || {};
}

export async function apiUpdatePortfolioPreferences(prefs: Partial<PortfolioPreferences>): Promise<PortfolioPreferences> {
  const userId = getUserId();
  console.log("apiUpdatePortfolioPreferences: userId=", userId, "prefs=", JSON.stringify(prefs));
  const resp: any = await api.patch(`/settings/${userId}/portfolio-preferences`, prefs);
  return resp?.data || {};
}

// AVATAR

export async function apiUploadAvatar(file: File): Promise<string> {
  const userId = getUserId();
  console.log("apiUploadAvatar: userId=", userId, "file=", file.name);
  const formData = new FormData();
  formData.append("file", file);
  const resp: any = await api.post(`/settings/${userId}/avatar`, formData);
  console.log("apiUploadAvatar: response=", JSON.stringify(resp).slice(0, 200));
  return resp?.avatar_url || "";
}

// SESSIONS

export async function apiGetSessions(): Promise<SessionInfo[]> {
  const userId = getUserId();
  console.log("apiGetSessions: userId=", userId);
  const resp: any = await api.get(`/settings/${userId}/sessions`);
  return resp?.data || [];
}

export async function apiDeleteSession(sessionId: string): Promise<void> {
  const userId = getUserId();
  console.log("apiDeleteSession: userId=", userId, "sessionId=", sessionId);
  await api.delete(`/settings/${userId}/sessions/${sessionId}`);
}

export async function apiDeleteAllSessions(): Promise<void> {
  const userId = getUserId();
  console.log("apiDeleteAllSessions: userId=", userId);
  await api.delete(`/settings/${userId}/sessions`);
}

// PASSWORD

export async function apiChangePassword(currentPassword: string, newPassword: string): Promise<void> {
  const userId = getUserId();
  console.log("apiChangePassword: userId=", userId);
  await api.post(`/settings/${userId}/change-password`, { current_password: currentPassword, new_password: newPassword });
}
