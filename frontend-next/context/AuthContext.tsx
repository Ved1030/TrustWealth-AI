"use client";

import { createContext, useContext, useEffect, useState, ReactNode, useCallback } from "react";
import { useRouter, usePathname } from "next/navigation";
import { AuthUser, LoginCredentials, SignupData, OnboardingData, UserRole, isGuestRouteAllowed } from "@/types/auth";
import {
  apiLogin,
  apiSignup,
  apiLogout,
  apiGetProfile,
  apiGoogleLogin,
  apiUpdateProfile as apiUpdateProfileFn,
  getStoredToken,
  storeToken,
  clearToken,
  getDefaultGuestUser,
} from "@/services/auth";
import { supabase } from "@/lib/supabase";

interface AuthContextType {
  user: AuthUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  isGuest: boolean;
  role: UserRole;
  canAccess: (pathname: string) => boolean;
  login: (credentials: LoginCredentials) => Promise<void>;
  signup: (data: SignupData) => Promise<void>;
  guestLogin: () => Promise<void>;
  googleLogin: () => Promise<void>;
  logout: () => Promise<void>;
  completeOnboarding: (data: OnboardingData) => Promise<void>;
  updateProfile: (updates: Partial<AuthUser>) => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const publicRoutes = ["/", "/login", "/register", "/auth/callback"];

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isGuest, setIsGuest] = useState(false);
  const [role, setRole] = useState<UserRole>("guest");
  const router = useRouter();
  const pathname = usePathname();

  const canAccess = useCallback(
    (route: string): boolean => {
      if (!isGuest) return true;
      return isGuestRouteAllowed(route);
    },
    [isGuest]
  );

  const refreshUser = useCallback(async () => {
    try {
      const profile = await apiGetProfile();
      if (profile) {
        setUser(profile);
        setIsGuest(false);
        setRole("user");
        return profile;
      }
    } catch {
      // ignore
    }
    return null;
  }, []);

  useEffect(() => {
    const init = async () => {
      try {
        const token = getStoredToken();
        console.log("[AUTHCTX] init start, token:", token ? `${token.slice(0, 20)}...` : "null");
        if (token) {
          const profile = await apiGetProfile();
          console.log("[AUTHCTX] apiGetProfile returned:", profile ? `user ${profile.id}` : "null");
          if (profile) {
            setUser(profile);
            setIsAuthenticated(true);
            setIsGuest(false);
            setRole("user");
            setIsLoading(false);
            return;
          }
        }

        const { data: { session } } = await supabase.auth.getSession();
        console.log("[AUTHCTX] supabase session:", session ? `token ${session.access_token.slice(0, 20)}...` : "null");
        if (session?.access_token) {
          storeToken(session.access_token);
          const profile = await apiGetProfile();
          console.log("[AUTHCTX] after store fallback, apiGetProfile:", profile ? `user ${profile.id}` : "null");
          if (profile) {
            setUser(profile);
            setIsAuthenticated(true);
            setIsGuest(false);
            setRole("user");
            setIsLoading(false);
            return;
          }
        }

        console.log("[AUTHCTX] no auth found, clearing token");
        clearToken();
      } catch (err) {
        console.log("[AUTHCTX] init error:", err);
        clearToken();
      }
      setIsLoading(false);
      console.log("[AUTHCTX] init done, isAuthenticated=false");
    };
    init();
  }, []);

  useEffect(() => {
    console.log("[AUTHCTX] redirect effect: isLoading=" + isLoading + " isAuth=" + isAuthenticated + " path=" + pathname);
    if (isLoading) return;
    if (isAuthenticated) {
      if (publicRoutes.includes(pathname) && pathname !== "/") {
        console.log("[AUTHCTX] → redirect to /dashboard (authenticated on public route)");
        router.push("/dashboard");
      }
      return;
    }
    if (!publicRoutes.includes(pathname)) {
      console.log("[AUTHCTX] → redirect to /login (not authenticated)");
      router.push("/login");
    }
  }, [isAuthenticated, isLoading, pathname, router]);

  const login = async (credentials: LoginCredentials) => {
    const { user } = await apiLogin(credentials);
    setUser(user);
    setIsAuthenticated(true);
    setIsGuest(false);
    setRole("user");
    if (!user.onboardingCompleted) {
      router.push("/onboarding");
    } else {
      router.push("/dashboard");
    }
  };

  const signup = async (data: SignupData) => {
    const { user } = await apiSignup(data);
    setUser(user);
    setIsAuthenticated(true);
    setIsGuest(false);
    setRole("user");
    router.push("/onboarding");
  };

  const guestLogin = async () => {
    const guestUser = getDefaultGuestUser();
    setUser(guestUser);
    setIsAuthenticated(true);
    setIsGuest(true);
    setRole("guest");
    router.push("/dashboard");
  };

  const googleLogin = async () => {
    await apiGoogleLogin();
  };

  const logout = async () => {
    await apiLogout();
    setUser(null);
    setIsAuthenticated(false);
    setIsGuest(false);
    setRole("guest");
    router.push("/login");
  };

  const completeOnboarding = async (data: OnboardingData) => {
    const updated = await apiUpdateProfileFn({
      riskProfile: data.riskAppetite as AuthUser["riskProfile"],
      investmentExperience: data.experience as AuthUser["investmentExperience"],
      onboardingCompleted: true,
    });
    if (updated) {
      setUser(updated);
    } else {
      setUser((prev) => prev ? { ...prev, onboardingCompleted: true, riskProfile: data.riskAppetite as AuthUser["riskProfile"], investmentExperience: data.experience as AuthUser["investmentExperience"] } : prev);
    }
    router.push("/dashboard");
  };

  const updateProfile = async (updates: Partial<AuthUser>) => {
    const updated = await apiUpdateProfileFn(updates);
    if (updated) {
      setUser(updated);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated,
        isLoading,
        isGuest,
        role,
        canAccess,
        login,
        signup,
        guestLogin,
        googleLogin,
        logout,
        completeOnboarding,
        updateProfile,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};
