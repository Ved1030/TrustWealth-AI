export interface AuthUser {
  id: number;
  name: string;
  email: string;
  avatar?: string;
  phoneNumber?: string;
  country?: string;
  timezone?: string;
  role: "user" | "guest" | "admin";
  subscriptionTier: "free" | "premium" | "enterprise";
  riskProfile?: "conservative" | "moderate" | "aggressive";
  investmentExperience?: "beginner" | "intermediate" | "advanced" | "expert";
  sectorsOfInterest?: string[];
  investmentGoals?: string[];
  portfolioSize?: string;
  onboardingCompleted: boolean;
  createdAt: number;
}

export interface AuthSession {
  token: string;
  user: AuthUser;
  expiresAt: number;
  isGuest: boolean;
}

export interface LoginCredentials {
  email: string;
  password: string;
  rememberMe?: boolean;
}

export interface SignupData {
  name: string;
  email: string;
  password: string;
}

export interface AuthState {
  user: AuthUser | null;
  session: AuthSession | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  isGuest: boolean;
}

export interface OnboardingData {
  experience: string;
  riskAppetite: string;
  sectors: string[];
  goals: string[];
  portfolioSize: string;
}

export type UserRole = "guest" | "user" | "admin";

export const GUEST_ALLOWED_ROUTES = [
  "/",
  "/dashboard",
  "/recommendations",
  "/market",
  "/login",
  "/register",
  "/onboarding",
];

export function isGuestRouteAllowed(pathname: string): boolean {
  return GUEST_ALLOWED_ROUTES.some(
    (route) => pathname === route || pathname.startsWith(route + "/")
  );
}

export const MOCK_USERS_KEY = "trustwealth_mock_users";
export const SESSION_KEY = "trustwealth_session";
