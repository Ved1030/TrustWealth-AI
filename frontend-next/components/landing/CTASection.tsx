"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, Brain } from "lucide-react";

export function CTASection() {
  return (
    <section className="relative py-24 lg:py-32 overflow-hidden">
      <div className="absolute inset-0 bg-grid opacity-20 pointer-events-none" />
      <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-[#00E5FF]/20 to-transparent" />

      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-[#00E5FF]/[0.03] rounded-full blur-3xl pointer-events-none" />

      <div className="relative max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
        >
          <div className="flex justify-center mb-6">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#00E5FF] to-[#00FF9C] flex items-center justify-center shadow-xl shadow-[#00E5FF]/20">
              <Brain size={32} className="text-[#050816]" />
            </div>
          </div>

          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black text-white mb-4 leading-[1.1]">
            Ready to Transform Your{" "}
            <span className="bg-gradient-to-r from-[#00E5FF] to-[#00FF9C] bg-clip-text text-transparent">
              Investment Strategy
            </span>
            ?
          </h2>

          <p className="text-lg text-[#64748B] max-w-2xl mx-auto mb-8">
            Join thousands of smart investors using AI-powered wealth intelligence. 
            No credit card required. Start with a free account.
          </p>

          <div className="flex flex-wrap justify-center gap-4">
            <Link
              href="/register"
              className="group inline-flex items-center gap-2 px-8 py-4 text-sm font-bold text-[#050816] bg-gradient-to-r from-[#00E5FF] to-[#00FF9C] rounded-xl hover:shadow-[0_0_30px_rgba(0,229,255,0.3)] transition-all"
            >
              Get Started Free
              <ArrowRight size={16} className="group-hover:translate-x-0.5 transition-transform" />
            </Link>
            <Link
              href="/login"
              className="inline-flex items-center gap-2 px-8 py-4 text-sm font-semibold text-white border border-[#1E293B] rounded-xl hover:border-[#00E5FF]/30 hover:bg-[#00E5FF]/5 transition-all"
            >
              Sign In
            </Link>
          </div>

          <p className="text-xs text-[#475569] mt-6">
            Free tier includes full access to AI recommendations and risk center &middot; No commitment required
          </p>
        </motion.div>
      </div>
    </section>
  );
}
