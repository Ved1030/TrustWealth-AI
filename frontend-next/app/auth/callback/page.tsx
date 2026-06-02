"use client";

import { useEffect, useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { storeToken } from "@/services/auth";
import api from "@/services/api";

export default function AuthCallbackPage() {
  const router = useRouter();
  const [error, setError] = useState("");

  const calledRef = useRef(false);

  useEffect(() => {
    if (calledRef.current) return;
    calledRef.current = true;

    async function handleCallback() {
      const params = new URLSearchParams(window.location.search);
      const code = params.get("code");

      if (!code) {
        setError("No authorization code received from Google. Please try again.");
        return;
      }

      try {
        const resp: any = await api.post("/auth/exchange", { code });
        if (!resp?.success || !resp?.access_token) {
          throw new Error(resp?.detail || "Failed to complete Google sign in");
        }
        storeToken(resp.access_token);
        if (resp?.user?.id) {
          localStorage.setItem("userId", String(resp.user.id));
        }
        window.location.href = "/dashboard";
      } catch (err: any) {
        console.error("OAuth exchange failed:", err);
        setError(err?.message || "Failed to complete Google sign in. Please try again.");
      }
    }

    handleCallback();
  }, []);

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#050816]">
        <div className="text-center max-w-md px-6">
          <p className="text-sm text-[#FF4D4D] mb-4">{error}</p>
          <button
            onClick={() => router.push("/login")}
            className="text-xs text-[#00E5FF] hover:text-[#00FF9C] transition-colors cursor-pointer bg-transparent border-none"
          >
            Back to Login
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#050816]">
      <div className="flex flex-col items-center gap-4">
        <div className="w-8 h-8 border-2 border-[#00E5FF] border-t-transparent rounded-full animate-spin" />
        <p className="text-sm text-[#64748B]">Signing you in...</p>
      </div>
    </div>
  );
}
