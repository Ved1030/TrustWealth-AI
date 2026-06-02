import api from "./api";
import type { DoctorContext, DoctorChatResponse, DoctorSnapshot, DoctorSpecialist } from "@/types/doctor";

// ── Doctor Context (dashboard data) ──

export async function apiGetDoctorContext(userId: string): Promise<DoctorContext> {
  const resp: any = await api.get(`/doctor/context/${userId}`);
  return resp || { success: false, scores: {}, grade: "C" } as any;
}

// ── Financial Snapshot ──

export async function apiGetDoctorSnapshot(userId: string): Promise<{ success: boolean; snapshot: DoctorSnapshot }> {
  const resp: any = await api.get(`/doctor/snapshot/${userId}`);
  return resp || { success: false, snapshot: null };
}

// ── Chat ──

export async function apiDoctorChat(
  userId: string,
  message: string
): Promise<DoctorChatResponse> {
  const resp: any = await api.post(`/doctor/chat/${userId}`, { message });
  return resp as DoctorChatResponse;
}

// ── Conversation History ──

export async function apiGetDoctorHistory(userId: string): Promise<{ data: any[]; count: number }> {
  try {
    const resp: any = await api.get(`/doctor/history/${userId}`);
    return resp || { data: [], count: 0 };
  } catch {
    return { data: [], count: 0 };
  }
}

// ── Clear Conversation ──

export async function apiClearDoctorHistory(userId: string): Promise<boolean> {
  try {
    await api.post(`/doctor/clear/${userId}`);
    return true;
  } catch {
    return false;
  }
}

// ── Specialists ──

export async function apiGetDoctorSpecialists(): Promise<DoctorSpecialist[]> {
  try {
    const resp: any = await api.get("/doctor/specialists");
    return resp?.data || [];
  } catch {
    return [];
  }
}

// ── Quick Health (lightweight, for nav-sidebar) ──

export async function apiQuickHealth(userId: string): Promise<{
  health_score: number;
  risk_score: number;
  diversification_score: number;
  grade: string;
  holdings_count?: number;
} | null> {
  try {
    const resp: any = await api.get(`/doctor/${userId}/quick-health`);
    return resp?.data || null;
  } catch {
    return null;
  }
}

// ── Backward compatibility aliases ──

export async function apiGetDoctorReport(userId: string): Promise<{ data: DoctorContext; newly_generated: boolean }> {
  const data = await apiGetDoctorContext(userId);
  return { data, newly_generated: false };
}

export async function apiRegenerateDoctorReport(userId: string): Promise<{ data: DoctorContext; newly_generated: boolean }> {
  const data = await apiGetDoctorContext(userId);
  return { data, newly_generated: true };
}

export async function apiCheckDoctorReport(userId: string): Promise<boolean> {
  try {
    const ctx = await apiGetDoctorContext(userId);
    return ctx?.success === true;
  } catch {
    return false;
  }
}
