"use client";

import { useAuth } from "@/context/AuthContext";
import { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { Mail, Lock, LogIn, Brain, Eye, EyeOff, User } from "lucide-react";

export default function LoginForm() {
  const { login, guestLogin, googleLogin } = useAuth();
  const [formData, setFormData] = useState({ email: "", password: "", rememberMe: false });
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isGuestLoading, setIsGuestLoading] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setIsLoading(true);
    try {
      await login(formData);
    } catch (err: any) {
      setError(err?.message || "Invalid credentials. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleGuestLogin = async () => {
    setError("");
    setIsGuestLoading(true);
    try {
      await guestLogin();
    } catch {
      setError("Guest login failed. Please try again.");
    } finally {
      setIsGuestLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setError("");
    setIsGoogleLoading(true);
    try {
      await googleLogin();
    } catch (err: any) {
      setError(err?.message || "Google login failed");
    } finally {
      setIsGoogleLoading(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="w-full max-w-[420px]"
    >
      <div className="relative rounded-2xl border border-[#1E293B] bg-[#0B1120]/80 backdrop-blur-xl p-8 shadow-2xl">
        <div className="absolute inset-0 rounded-2xl bg-gradient-to-b from-[#00E5FF]/[0.02] to-transparent pointer-events-none" />

        <div className="text-center mb-8">
          <div className="flex justify-center mb-4">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#00E5FF] to-[#00FF9C] flex items-center justify-center shadow-xl shadow-[#00E5FF]/20">
              <Brain size={28} className="text-[#050816]" />
            </div>
          </div>
          <h1 className="text-xl font-bold text-white mb-1">Welcome Back</h1>
          <p className="text-sm text-[#64748B]">Sign in to your AI portfolio terminal</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="group">
            <div className="flex items-center h-12 bg-[#050816] border border-[#1E293B] rounded-xl focus-within:border-[#00E5FF]/50 focus-within:shadow-[0_0_15px_rgba(0,229,255,0.05)] transition-all">
              <div className="flex items-center justify-center w-12 h-12 border-r border-[#1E293B]">
                <Mail size={18} className="text-[#475569] group-focus-within:text-[#00E5FF] transition-colors" />
              </div>
              <input
                type="email"
                placeholder="Email address"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                required
                className="w-full h-12 bg-transparent px-4 text-sm text-white placeholder-[#475569] outline-none font-medium"
              />
            </div>
          </div>

          <div className="group">
            <div className="flex items-center h-12 bg-[#050816] border border-[#1E293B] rounded-xl focus-within:border-[#00E5FF]/50 focus-within:shadow-[0_0_15px_rgba(0,229,255,0.05)] transition-all">
              <div className="flex items-center justify-center w-12 h-12 border-r border-[#1E293B]">
                <Lock size={18} className="text-[#475569] group-focus-within:text-[#00E5FF] transition-colors" />
              </div>
              <input
                type={showPassword ? "text" : "password"}
                placeholder="Password"
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                required
                className="w-full h-12 bg-transparent px-4 text-sm text-white placeholder-[#475569] outline-none font-medium"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="flex items-center justify-center w-12 h-12 text-[#475569] hover:text-[#00E5FF] transition-colors cursor-pointer"
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={formData.rememberMe}
                onChange={(e) => setFormData({ ...formData, rememberMe: e.target.checked })}
                className="w-4 h-4 rounded border-[#1E293B] bg-[#050816] text-[#00E5FF] focus:ring-[#00E5FF]/30 focus:ring-offset-0 accent-[#00E5FF]"
              />
              <span className="text-xs text-[#64748B]">Remember me</span>
            </label>
            <button
              type="button"
              className="text-xs text-[#00E5FF] hover:text-[#00FF9C] transition-colors cursor-pointer"
            >
              Forgot password?
            </button>
          </div>

          {error && (
            <motion.div
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-xs text-[#FF4D4D] bg-[#FF4D4D]/5 border border-[#FF4D4D]/10 rounded-lg px-4 py-2.5 text-center font-medium"
            >
              {error}
            </motion.div>
          )}

          <motion.button
            type="submit"
            disabled={isLoading}
            whileHover={{ scale: 1.01 }}
            whileTap={{ scale: 0.99 }}
            className="w-full h-12 rounded-xl font-bold text-sm text-[#050816] bg-gradient-to-r from-[#00E5FF] to-[#00FF9C] hover:shadow-[0_0_20px_rgba(0,229,255,0.3)] transition-all disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
          >
            {isLoading ? (
              <>
                <div className="w-4 h-4 border-2 border-[#050816] border-t-transparent rounded-full animate-spin" />
                Authenticating...
              </>
            ) : (
              <>
                <LogIn size={16} />
                Secure Login
              </>
            )}
          </motion.button>
        </form>

        <div className="mt-4">
          <motion.button
            onClick={handleGuestLogin}
            disabled={isGuestLoading}
            whileHover={{ scale: 1.01 }}
            whileTap={{ scale: 0.99 }}
            className="w-full h-11 rounded-xl font-medium text-sm text-[#64748B] border border-[#1E293B] hover:border-[#00E5FF]/30 hover:text-white bg-transparent hover:bg-[#00E5FF]/5 transition-all disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
          >
            {isGuestLoading ? (
              <div className="w-4 h-4 border-2 border-[#64748B] border-t-transparent rounded-full animate-spin" />
            ) : (
              <>
                <User size={16} />
                Continue as Guest
              </>
            )}
          </motion.button>
        </div>

        <div className="relative my-4">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-[#1E293B]" />
          </div>
          <div className="relative flex justify-center text-xs">
            <span className="bg-[#0B1120]/80 px-2 text-[#475569]">or continue with</span>
          </div>
        </div>

        <motion.button
          onClick={handleGoogleLogin}
          disabled={isGoogleLoading}
          whileHover={{ scale: 1.01 }}
          whileTap={{ scale: 0.99 }}
          className="w-full h-11 rounded-xl font-medium text-sm text-[#64748B] border border-[#1E293B] hover:border-[#00E5FF]/30 hover:text-white bg-transparent hover:bg-[#00E5FF]/5 transition-all disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
        >
          {isGoogleLoading ? (
            <div className="w-4 h-4 border-2 border-[#64748B] border-t-transparent rounded-full animate-spin" />
          ) : (
            <>
              <svg className="w-4 h-4" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z"/>
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
              </svg>
              Continue with Google
            </>
          )}
        </motion.button>

        <div className="mt-6 text-center">
          <p className="text-sm text-[#64748B]">
            New to TrustWealth AI?{" "}
            <Link href="/register" className="text-[#00E5FF] hover:text-[#00FF9C] font-semibold transition-colors">
              Create Account
            </Link>
          </p>
        </div>

        <div className="mt-4 pt-4 border-t border-[#1E293B] text-center">
          <p className="text-[10px] text-[#475569]">
            Demo: <span className="text-[#64748B] font-mono">demo@trustwealth.ai</span> / <span className="text-[#64748B] font-mono">password</span>
          </p>
        </div>
      </div>
    </motion.div>
  );
}
