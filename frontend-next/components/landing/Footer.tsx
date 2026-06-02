"use client";

import Link from "next/link";
import { Brain, Github, Twitter, Linkedin, Mail } from "lucide-react";

const footerLinks = [
  {
    title: "Platform",
    links: [
      { label: "Dashboard", href: "/dashboard" },
      { label: "Portfolio", href: "/portfolio" },
      { label: "Risk Center", href: "/risk" },
      { label: "Market Intelligence", href: "/market" },
    ],
  },
  {
    title: "Company",
    links: [
      { label: "About", href: "#" },
      { label: "Blog", href: "#" },
      { label: "Careers", href: "#" },
      { label: "Contact", href: "#" },
    ],
  },
  {
    title: "Legal",
    links: [
      { label: "Terms of Service", href: "#" },
      { label: "Privacy Policy", href: "#" },
      { label: "Cookie Policy", href: "#" },
      { label: "GDPR", href: "#" },
    ],
  },
];

export function Footer() {
  return (
    <footer className="relative border-t border-[#1E293B] bg-[#050816]">
      <div className="absolute inset-0 bg-grid opacity-10 pointer-events-none" />

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-8 lg:gap-12">
          <div className="lg:col-span-2">
            <Link href="/" className="flex items-center gap-2.5 mb-4">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#00E5FF] to-[#00FF9C] flex items-center justify-center shadow-lg shadow-[#00E5FF]/20">
                <Brain size={16} className="text-[#050816]" />
              </div>
              <div className="flex flex-col">
                <span className="text-sm font-bold text-white tracking-tight leading-none">TrustWealth</span>
                <span className="text-[10px] font-semibold text-[#00E5FF] tracking-widest uppercase leading-none mt-0.5">AI Terminal</span>
              </div>
            </Link>
            <p className="text-sm text-[#64748B] max-w-xs mb-6">
              Institutional-grade AI-powered portfolio intelligence for everyone. Make smarter investment decisions with the power of machine learning.
            </p>
            <div className="flex items-center gap-3">
              {[
                { icon: Github, href: "#", label: "github" },
                { icon: Twitter, href: "#", label: "twitter" },
                { icon: Linkedin, href: "#", label: "linkedin" },
                { icon: Mail, href: "#", label: "mail" },
              ].map((social) => {
                const Icon = social.icon;
                return (
                  <a
                    key={social.label}
                    href={social.href}
                    className="w-9 h-9 rounded-lg border border-[#1E293B] flex items-center justify-center text-[#64748B] hover:text-[#00E5FF] hover:border-[#00E5FF]/30 transition-all"
                  >
                    <Icon size={16} />
                  </a>
                );
              })}
            </div>
          </div>

          {footerLinks.map((group) => (
            <div key={group.title}>
              <h3 className="text-xs font-bold text-white tracking-wider uppercase mb-4">{group.title}</h3>
              <ul className="space-y-2.5">
                {group.links.map((link) => (
                  <li key={link.label}>
                    <Link
                      href={link.href}
                      className="text-sm text-[#64748B] hover:text-white transition-colors"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-12 pt-8 border-t border-[#1E293B] flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-xs text-[#475569]">
            &copy; {new Date().getFullYear()} TrustWealth AI. All rights reserved.
          </p>
          <p className="text-xs text-[#475569]">
            Powered by advanced machine learning &middot; Not financial advice
          </p>
        </div>
      </div>
    </footer>
  );
}
