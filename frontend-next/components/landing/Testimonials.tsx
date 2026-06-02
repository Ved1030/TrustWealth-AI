"use client";

import { motion } from "framer-motion";
import { Star } from "lucide-react";

const testimonials = [
  {
    name: "Sarah Chen",
    role: "Portfolio Manager, $200M AUM",
    avatar: "SC",
    content: "TrustWealth AI has transformed how I analyze risk. The stress testing module alone saved us from a significant drawdown during the March correction. The AI's ability to correlate seemingly unrelated market signals is remarkable.",
    rating: 5,
  },
  {
    name: "Marcus Rivera",
    role: "Independent Investor",
    avatar: "MR",
    content: "I've been investing for 15 years and this is the most powerful tool I've ever used. The AI recommendations are consistently on point, and the explainability feature helps me understand the 'why' behind every suggestion.",
    rating: 5,
  },
  {
    name: "Dr. Aisha Patel",
    role: "Financial Advisor, CFP",
    avatar: "AP",
    content: "My clients love the Trust Analytics dashboard. Being able to show them institutional-grade trust scores and ESG evaluations has been a game-changer for client confidence and retention.",
    rating: 5,
  },
  {
    name: "James Okonkwo",
    role: "Hedge Fund Analyst",
    avatar: "JO",
    content: "The market intelligence suite is best-in-class. The sentiment analysis combined with anomaly detection gives us an edge that was previously only available to tier-1 institutions with massive research budgets.",
    rating: 5,
  },
];

export function Testimonials() {
  return (
    <section id="testimonials" className="relative py-24 lg:py-32 overflow-hidden">
      <div className="absolute inset-0 bg-grid opacity-20 pointer-events-none" />
      <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-[#00E5FF]/20 to-transparent" />
      <div className="absolute inset-0 bg-gradient-to-b from-[#050816] via-[#0B1120]/30 to-[#050816] pointer-events-none" />

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-16"
        >
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-[#00E5FF]/20 bg-[#00E5FF]/5 mb-4">
            <span className="text-xs font-semibold text-[#00E5FF] tracking-wider">TESTIMONIALS</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-black text-white mb-4">
            Trusted by{" "}
            <span className="bg-gradient-to-r from-[#00E5FF] to-[#00FF9C] bg-clip-text text-transparent">
              Smart Investors
            </span>
          </h2>
          <p className="text-[#64748B] max-w-2xl mx-auto">
            Hear from the professionals and individual investors who use TrustWealth AI daily.
          </p>
        </motion.div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {testimonials.map((t, i) => (
            <motion.div
              key={t.name}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.08 }}
              className="group relative rounded-2xl border border-[#1E293B] bg-[#0B1120]/60 p-6 hover:border-[#00E5FF]/20 transition-all duration-300"
            >
              <div className="flex gap-1 mb-4">
                {Array.from({ length: t.rating }).map((_, j) => (
                  <Star key={j} size={14} className="fill-[#FFC857] text-[#FFC857]" />
                ))}
              </div>

              <p className="text-sm text-[#94A3B8] leading-relaxed mb-6">&ldquo;{t.content}&rdquo;</p>

              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-gradient-to-br from-[#00E5FF] to-[#00FF9C] flex items-center justify-center text-[10px] font-bold text-[#050816]">
                  {t.avatar}
                </div>
                <div>
                  <p className="text-xs font-semibold text-white">{t.name}</p>
                  <p className="text-[10px] text-[#64748B]">{t.role}</p>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
