"use client";

import { useAuth } from "@/context/AuthContext";
import { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { Lock, Mail, User, UserPlus, Brain, Eye, EyeOff, CheckCircle2, XCircle } from "lucide-react";

function PasswordStrength({ password }: { password: string }) {
  const checks = [
    { label: "At least 8 characters", pass: password.length >= 8 },
    { label: "Contains uppercase", pass: /[A-Z]/.test(password) },
    { label: "Contains lowercase", pass: /[a-z]/.test(password) },
    { label: "Contains number", pass: /\d/.test(password) },
  ];
  const score = checks.filter((c) => c.pass).length;

  return (
    <div className="space-y-1.5">
      <div className="flex gap-1">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className={`h-1 flex-1 rounded-full transition-all ${
              i <= score
                ? score <= 2
                  ? "bg-[#FF4D4D]"
                  : score === 3
                  ? "bg-[#FFC857]"
                  : "bg-[#00FF9C]"
                : "bg-[#1E293B]"
            }`}
          />
        ))}
      </div>
      <div className="space-y-1">
        {checks.map((check) => (
          <div key={check.label} className="flex items-center gap-1.5">
            {check.pass ? (
              <CheckCircle2 size={10} className="text-[#00FF9C]" />
            ) : (
              <XCircle size={10} className="text-[#475569]" />
            )}
            <span className={`text-[10px] ${check.pass ? "text-[#64748B]" : "text-[#475569]"}`}>
              {check.label}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function RegisterForm() {
  const { signup } = useAuth();
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
  });
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (formData.password !== formData.confirmPassword) {
      setError("Passwords do not match");
      return;
    }

    if (formData.password.length < 8) {
      setError("Password must be at least 8 characters");
      return;
    }

    setIsLoading(true);
    try {
      await signup({
        name: formData.name,
        email: formData.email,
        password: formData.password,
      });
    } catch (err: any) {
      setError(err?.message || "Registration failed. Please try again.");
    } finally {
      setIsLoading(false);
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
          <h1 className="text-xl font-bold text-white mb-1">Create Account</h1>
          <p className="text-sm text-[#64748B]">Join the AI-powered investment platform</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="group">
            <div className="flex items-center h-12 bg-[#050816] border border-[#1E293B] rounded-xl focus-within:border-[#00E5FF]/50 focus-within:shadow-[0_0_15px_rgba(0,229,255,0.05)] transition-all">
              <div className="flex items-center justify-center w-12 h-12 border-r border-[#1E293B]">
                <User size={18} className="text-[#475569] group-focus-within:text-[#00E5FF] transition-colors" />
              </div>
              <input
                type="text"
                placeholder="Full name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                required
                className="w-full h-12 bg-transparent px-4 text-sm text-white placeholder-[#475569] outline-none font-medium"
              />
            </div>
          </div>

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
                minLength={8}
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
            {formData.password && <PasswordStrength password={formData.password} />}
          </div>

          <div className="group">
            <div className="flex items-center h-12 bg-[#050816] border border-[#1E293B] rounded-xl focus-within:border-[#00E5FF]/50 focus-within:shadow-[0_0_15px_rgba(0,229,255,0.05)] transition-all">
              <div className="flex items-center justify-center w-12 h-12 border-r border-[#1E293B]">
                <Lock size={18} className="text-[#475569] group-focus-within:text-[#00E5FF] transition-colors" />
              </div>
              <input
                type={showConfirmPassword ? "text" : "password"}
                placeholder="Confirm password"
                value={formData.confirmPassword}
                onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                required
                className="w-full h-12 bg-transparent px-4 text-sm text-white placeholder-[#475569] outline-none font-medium"
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                className="flex items-center justify-center w-12 h-12 text-[#475569] hover:text-[#00E5FF] transition-colors cursor-pointer"
              >
                {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
            {formData.confirmPassword && formData.password !== formData.confirmPassword && (
              <p className="text-[10px] text-[#FF4D4D] mt-1">Passwords do not match</p>
            )}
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
                Creating Account...
              </>
            ) : (
              <>
                <UserPlus size={16} />
                Create Account
              </>
            )}
          </motion.button>
        </form>

        <div className="mt-6 text-center">
          <p className="text-sm text-[#64748B]">
            Already have an account?{" "}
            <Link href="/login" className="text-[#00E5FF] hover:text-[#00FF9C] font-semibold transition-colors">
              Sign In
            </Link>
          </p>
        </div>

        <div className="mt-4 pt-4 border-t border-[#1E293B]">
          <p className="text-[10px] text-[#475569] text-center">
            By creating an account, you agree to our{" "}
            <span className="text-[#64748B]">Terms of Service</span> and{" "}
            <span className="text-[#64748B]">Privacy Policy</span>
          </p>
        </div>
      </div>
    </motion.div>
  );
}
