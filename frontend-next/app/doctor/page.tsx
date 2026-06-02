"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";

export default function DoctorPageRedirect() {
  const router = useRouter();

  useEffect(() => {
    router.replace("/portfolio-doctor");
  }, [router]);

  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="flex items-center gap-2 text-muted-foreground">
        <Loader2 size={16} className="animate-spin" />
        <span className="text-sm">Redirecting to AI Doctor...</span>
      </div>
    </div>
  );
}
