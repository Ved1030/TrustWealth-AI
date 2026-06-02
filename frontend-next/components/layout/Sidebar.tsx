"use client";

import { useState, memo } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  LayoutDashboard,
  Briefcase,
  Stethoscope,
  Target,
  Zap,
  Settings,
  LogOut,
  ChevronLeft,
  ChevronRight,
  Brain,
  Menu,
  X,
  LineChart,
  TrendingUp,
  Eye,
  MessageSquare,
  Bell,
  UserCheck,
  Shield,
  Lock,
  Sparkles,
  ArrowUpRight,
} from "lucide-react";
import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import { useAuth } from "@/context/AuthContext";
import { isGuestRouteAllowed } from "@/types/auth";
import { logRender } from "@/lib/perf";

interface NavItem {
  name: string;
  href: string;
  icon: React.ElementType;
  badge?: string;
}

const primaryNav: NavItem[] = [
  { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { name: "Portfolio", href: "/portfolio", icon: Briefcase },
  { name: "Recommendations", href: "/recommendations", icon: TrendingUp, badge: "AI" },
  { name: "Risk Center", href: "/risk", icon: Shield },
  { name: "AI Doctor", href: "/portfolio-doctor", icon: Stethoscope },
  { name: "Stress Testing", href: "/stress-test", icon: Zap },
  { name: "Market Intelligence", href: "/market", icon: LineChart },
  { name: "Goals", href: "/goals", icon: Target },
  { name: "Trust Analytics", href: "/trust", icon: UserCheck },
];

const secondaryNav: NavItem[] = [
  { name: "Watchlist", href: "/watchlist", icon: Eye },
  { name: "Assistant", href: "/assistant", icon: MessageSquare, badge: "BETA" },
  { name: "Notifications", href: "/notifications", icon: Bell },
  { name: "Settings", href: "/settings", icon: Settings },
];

function isLockedForGuest(href: string): boolean {
  return !isGuestRouteAllowed(href);
}

const NavItemComponent = memo(function NavItemComponent({
  item,
  collapsed: col,
  pathname,
  isGuest,
  onNavigate,
}: {
  item: NavItem;
  collapsed: boolean;
  pathname: string;
  isGuest: boolean;
  onNavigate: () => void;
}) {
  const active = pathname === item.href || (item.href !== "/dashboard" && (pathname === item.href + "/" || pathname.startsWith(item.href + "/")));
  const Icon = item.icon;
  const locked = isGuest && isLockedForGuest(item.href);

  return (
    <Link href={item.href} onClick={onNavigate}>
      <motion.div
        whileHover={{ x: col ? 0 : 4 }}
        whileTap={{ scale: 0.97 }}
        className={twMerge(
          clsx(
            "relative flex items-center gap-3 rounded-xl transition-all duration-200",
            col ? "justify-center h-11 w-11 mx-auto" : "px-3 py-2.5",
            active
              ? "bg-gradient-to-r from-primary/10 to-transparent text-primary"
              : "text-muted-foreground hover:text-foreground hover:bg-white/[0.03]",
            locked && "opacity-80"
          )
        )}
      >
        {active && !col && (
          <motion.div
            layoutId="sidebar-active-indicator"
            className="absolute left-0 top-1/2 -translate-y-1/2 w-0.5 h-6 rounded-full bg-primary shadow-[0_0_8px_var(--primary)]"
            transition={{ type: "spring", stiffness: 300, damping: 30 }}
          />
        )}
        <div className={clsx(
          "relative flex items-center justify-center w-9 h-9 rounded-lg transition-all duration-200",
          active ? "bg-primary/10 text-primary" : "text-muted-foreground"
        )}>
          <Icon size={18} />
        </div>
        {!col && (
          <div className="flex-1 flex items-center justify-between min-w-0">
            <span className="text-sm font-medium truncate">{item.name}</span>
            <div className="flex items-center gap-1.5">
              {locked && (
                <Lock size={12} className="text-muted shrink-0" />
              )}
              {item.badge && (
                <span className={clsx(
                  "text-[10px] font-bold px-1.5 py-0.5 rounded border",
                  item.badge === "AI"
                    ? "bg-primary/10 text-primary border-primary/20"
                    : "bg-warning/10 text-warning border-warning/20"
                )}>
                  {item.badge}
                </span>
              )}
            </div>
          </div>
        )}
        {locked && col && (
          <div className="absolute -top-0.5 -right-0.5">
            <Lock size={8} className="text-muted" />
          </div>
        )}
      </motion.div>
    </Link>
  );
});

export const Sidebar = memo(function Sidebar() {
  logRender("Sidebar");
  const pathname = usePathname();
  const { logout, isGuest } = useAuth();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const closeMobile = () => setMobileOpen(false);

  return (
    <>
      <button
        onClick={() => setMobileOpen(!mobileOpen)}
        className="fixed top-4 left-4 z-[100] lg:hidden flex items-center justify-center w-10 h-10 rounded-xl bg-card border-border text-foreground"
        aria-label="Toggle menu"
      >
        {mobileOpen ? <X size={18} /> : <Menu size={18} />}
      </button>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeMobile}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 lg:hidden"
          />
        )}
      </AnimatePresence>

      <aside
        className={clsx(
          "fixed lg:sticky top-0 z-50 h-screen flex flex-col",
          "bg-sidebar/95 backdrop-blur-xl border-r border-border",
          "transition-all duration-300 ease-in-out shrink-0",
          collapsed ? "w-[72px]" : "w-[240px]",
          mobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        )}
      >
        <div className={clsx(
          "flex items-center h-16 border-b border-border shrink-0",
          collapsed ? "justify-center" : "px-5 justify-between"
        )}>
          {!collapsed ? (
            <Link href="/dashboard" onClick={closeMobile} className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary to-success flex items-center justify-center shadow-lg shadow-primary/20">
                <Brain size={16} className="text-primary-foreground" />
              </div>
              <div className="flex flex-col">
                <span className="text-sm font-bold text-foreground tracking-tight leading-none">
                  TrustWealth
                </span>
                <span className="text-[10px] font-semibold text-primary tracking-widest uppercase leading-none mt-0.5">
                  AI Terminal
                </span>
              </div>
            </Link>
          ) : (
            <Link href="/dashboard" onClick={closeMobile}>
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary to-success flex items-center justify-center shadow-lg shadow-primary/20">
                <Brain size={16} className="text-primary-foreground" />
              </div>
            </Link>
          )}
        </div>

        <div className="flex-1 overflow-y-auto no-scrollbar py-4 px-2 space-y-5">
          <div>
            {!collapsed && (
              <div className="px-3 mb-2">
                <span className="text-[10px] font-semibold text-muted tracking-widest uppercase">
                  Main
                </span>
              </div>
            )}
            <nav className="space-y-1">
              {primaryNav.map((item) => (
                <NavItemComponent key={item.href} item={item} collapsed={collapsed} pathname={pathname} isGuest={isGuest} onNavigate={closeMobile} />
              ))}
            </nav>
          </div>

          <div>
            {!collapsed && (
              <div className="px-3 mb-2">
                <span className="text-[10px] font-semibold text-muted tracking-widest uppercase">
                  Tools
                </span>
              </div>
            )}
            <nav className="space-y-1">
              {secondaryNav.map((item) => (
                <NavItemComponent key={item.href} item={item} collapsed={collapsed} pathname={pathname} isGuest={isGuest} onNavigate={closeMobile} />
              ))}
            </nav>
          </div>
        </div>

        <div className="border-t border-border p-3 shrink-0 space-y-2">
          {isGuest && !collapsed && (
            <Link href="/register" onClick={closeMobile}>
              <motion.div
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.97 }}
                className="flex items-center gap-2 px-3 py-2.5 rounded-xl bg-gradient-to-r from-primary/10 to-success/10 border border-primary/20 hover:border-primary/40 transition-all cursor-pointer"
              >
                <Sparkles size={14} className="text-primary shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-[10px] font-bold text-primary leading-tight">Unlock Full AI Terminal</p>
                  <p className="text-[8px] text-muted-foreground">Premium features await</p>
                </div>
                <ArrowUpRight size={12} className="text-primary shrink-0" />
              </motion.div>
            </Link>
          )}

          <motion.button
            onClick={logout}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.97 }}
            className={clsx(
              "flex items-center gap-3 w-full rounded-xl transition-all duration-200 text-danger hover:bg-danger/5 cursor-pointer",
              collapsed ? "justify-center h-11" : "px-3 py-2.5"
            )}
          >
            <div className="flex items-center justify-center w-9 h-9 rounded-lg">
              <LogOut size={18} />
            </div>
            {!collapsed && <span className="text-sm font-medium">Sign Out</span>}
          </motion.button>

          {isGuest && !collapsed && (
            <div className="px-3 py-2 rounded-lg bg-warning/5 border border-warning/10">
              <p className="text-[10px] font-semibold text-warning text-center">Guest Mode</p>
            </div>
          )}

          <div className="flex justify-center">
            <button
              onClick={() => setCollapsed(!collapsed)}
              className="hidden lg:flex items-center justify-center w-9 h-9 rounded-lg text-muted hover:text-foreground hover:bg-white/5 transition-all cursor-pointer"
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            >
              {collapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
            </button>
          </div>
        </div>
      </aside>
    </>
  );
});
