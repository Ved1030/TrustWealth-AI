"use client";

import { ReactNode, Suspense, memo } from "react";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { useAuth } from "@/context/AuthContext";
import { Sidebar } from "./Sidebar";
import { TopNavbar } from "./TopNavbar";
import { RouteGuard } from "@/components/auth/RouteGuard";
import { Loader2 } from "lucide-react";

interface AppShellProps {
  children: ReactNode;
}

const authRoutes = ["/login", "/register"];

const pageTransition = {
  initial: { opacity: 0 },
  animate: { opacity: 1 },
  exit: { opacity: 0 },
  transition: { duration: 0.15 },
};

function PageShell({ children }: { children: ReactNode }) {
  return (
    <motion.div
      {...pageTransition}
      className="flex-1 min-h-0 flex flex-col overflow-y-auto no-scrollbar bg-background"
    >
      <RouteGuard>
        <Suspense fallback={
          <div className="flex items-center justify-center h-64">
            <Loader2 size={24} className="text-primary animate-spin" />
          </div>
        }>
          {children}
        </Suspense>
      </RouteGuard>
    </motion.div>
  );
}

const MemoizedSidebar = memo(Sidebar);
const MemoizedTopNavbar = memo(TopNavbar);

export function DashboardLayout({ children }: AppShellProps) {
  const pathname = usePathname();
  const { isLoading } = useAuth();

  const isLandingPage = pathname === "/";
  const isAuthPage = authRoutes.includes(pathname);
  const isOnboardingPage = pathname.startsWith("/onboarding");

  if (isLandingPage) {
    return <>{children}</>;
  }

  if (isLoading) {
    return (
      <div className="flex h-screen items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-3">
          <Loader2 size={32} className="text-primary animate-spin" />
          <p className="text-sm text-muted-foreground font-mono">Initializing terminal...</p>
        </div>
      </div>
    );
  }

  if (isAuthPage || isOnboardingPage) {
    return <>{children}</>;
  }

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      <MemoizedSidebar />
      <div className="flex-1 flex flex-col h-screen min-w-0">
        <MemoizedTopNavbar />
        <PageShell key={pathname}>{children}</PageShell>
      </div>
    </div>
  );
}
