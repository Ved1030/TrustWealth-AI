import { AuthUser, LoginCredentials, SignupData } from "@/types/auth";
import api from "./api";

const TOKEN_KEY = "trustwealth_token";

export function getStoredToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(TOKEN_KEY);
}

export function storeToken(token: string): void {
  localStorage.setItem(TOKEN_KEY, token);
}

export function clearToken(): void {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem("userId");
}

export async function apiLogin(credentials: LoginCredentials): Promise<{ user: AuthUser; accessToken: string }> {
  const resp: any = await api.post("/auth/login", {
    email: credentials.email,
    password: credentials.password,
  });

  if (!resp?.success) throw new Error(resp?.detail || "Login failed");

  storeToken(resp.access_token);

  const d = resp.user || {};

  const userId = d.id || 0;
  localStorage.setItem("userId", String(userId));

  return {
    accessToken: resp.access_token || "",
    user: {
      id: userId,
      name: d.full_name || d.email || "User",
      email: d.email || "",
      role: "user",
      subscriptionTier: d.subscription_tier || "free",
      riskProfile: d.risk_profile || undefined,
      investmentExperience: d.investment_experience || undefined,
      onboardingCompleted: d.onboarding_completed ?? false,
      createdAt: Date.now(),
    },
  };
}

export async function apiSignup(data: SignupData): Promise<{ user: AuthUser }> {
  const resp: any = await api.post("/auth/signup", {
    email: data.email,
    password: data.password,
    full_name: data.name,
  });

  if (!resp?.success) throw new Error(resp?.detail || "Signup failed");

  const d = resp.user || {};

  return {
    user: {
      id: d.id || 0,
      name: data.name,
      email: d.email || data.email,
      role: "user",
      subscriptionTier: "free",
      onboardingCompleted: false,
      createdAt: Date.now(),
    },
  };
}

export async function apiLogout(): Promise<void> {
  try {
    await api.post("/auth/logout");
  } catch {
    // ignore logout errors
  }
  clearToken();
}

export async function apiGetProfile(): Promise<AuthUser | null> {
  const token = getStoredToken();
  if (!token) return null;

  try {
    const resp: any = await api.get("/auth/me");
    console.log("[apiGetProfile] raw resp:", JSON.stringify(resp).slice(0, 200));
    if (!resp?.success) {
      console.log("[apiGetProfile] resp.success is falsy, resp keys:", Object.keys(resp || {}));
      return null;
    }

    const d = resp.data || resp;
    console.log("[apiGetProfile] d:", JSON.stringify(d).slice(0, 200));

    const userId = d.id || 0;
    localStorage.setItem("userId", String(userId));

    return {
      id: userId,
      name: d.full_name || d.email || "User",
      email: d.email || "",
      avatar: d.avatar_url || undefined,
      phoneNumber: d.phone_number || undefined,
      country: d.country || undefined,
      timezone: d.timezone || undefined,
      role: "user",
      subscriptionTier: d.subscription_tier || "free",
      riskProfile: d.risk_profile || undefined,
      investmentExperience: d.investment_experience || undefined,
      onboardingCompleted: d.onboarding_completed ?? false,
      createdAt: Date.now(),
    };
  } catch (err) {
    console.log("[apiGetProfile] catch error:", err);
    return null;
  }
}

export async function apiUpdateProfile(updates: Partial<AuthUser>): Promise<AuthUser | null> {
  const userId = localStorage.getItem("userId");
  if (!userId) return null;

  const payload: Record<string, any> = {};
  if (updates.name !== undefined) payload.full_name = updates.name;
  if (updates.phoneNumber !== undefined) payload.phone_number = updates.phoneNumber;
  if (updates.country !== undefined) payload.country = updates.country;
  if (updates.timezone !== undefined) payload.timezone = updates.timezone;
  if (updates.avatar !== undefined) payload.avatar_url = updates.avatar;
  if (updates.subscriptionTier !== undefined) payload.subscription_tier = updates.subscriptionTier;
  if (updates.riskProfile !== undefined) payload.risk_profile = updates.riskProfile;
  if (updates.investmentExperience !== undefined) payload.investment_experience = updates.investmentExperience;
  if (updates.onboardingCompleted !== undefined) payload.onboarding_completed = updates.onboardingCompleted;

  try {
    const resp: any = await api.put(`/profile/${userId}`, payload);
    const profile = resp?.data;
    if (profile) {
      return {
        id: profile.id || userId,
        email: profile.email || "",
        name: profile.full_name || "",
        phoneNumber: profile.phone_number || undefined,
        country: profile.country || undefined,
        timezone: profile.timezone || undefined,
        avatar: profile.avatar_url || undefined,
        subscriptionTier: profile.subscription_tier || undefined,
        riskProfile: profile.risk_profile || undefined,
        investmentExperience: profile.investment_experience || undefined,
        onboardingCompleted: profile.onboarding_completed || false,
      } as AuthUser;
    }
    return null;
  } catch {
    return null;
  }
}

export async function apiGoogleLogin(): Promise<void> {
  const resp: any = await api.post("/auth/google");
  if (!resp?.success || !resp?.url) throw new Error("Failed to get Google login URL");
  window.location.href = resp.url;
}

export function getDefaultGuestUser(): AuthUser {
  return {
    id: Date.now(),
    name: "Guest User",
    email: "guest@trustwealth.ai",
    role: "guest",
    subscriptionTier: "free",
    onboardingCompleted: true,
    createdAt: Date.now(),
  };
}
