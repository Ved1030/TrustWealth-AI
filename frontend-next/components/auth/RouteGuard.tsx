"use client";

import { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { LockedPage } from "./LockedPage";

interface RouteGuardProps {
  children: ReactNode;
}

export function RouteGuard({ children }: RouteGuardProps) {
  const pathname = usePathname();
  const { canAccess } = useAuth();

  if (canAccess(pathname)) {
    return <>{children}</>;
  }

  return <LockedPage feature={pathname} />;
}
