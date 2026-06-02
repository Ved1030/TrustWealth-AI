"use client";

import { motion } from "framer-motion";
import { PageContainer, SectionHeader } from "@/components/layout/PageContainer";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Bell, TrendingUp, TrendingDown, Shield, AlertTriangle, Info, CheckCircle, ArrowRight } from "lucide-react";

const notifications = [
  { type: "alert", icon: TrendingUp, text: "RELIANCE broke above ₹2,850 resistance. Bullish signal confirmed.", time: "2 min ago", variant: "success" as const },
  { type: "warning", icon: AlertTriangle, text: "INFY showing increased volatility. Setting stop-loss at ₹1,520.", time: "15 min ago", variant: "warning" as const },
  { type: "info", icon: Info, text: "Portfolio rebalancing completed. New allocation: Large Cap 55%, Mid Cap 25%, Small Cap 10%, ETF 10%.", time: "1 hour ago", variant: "default" as const },
  { type: "alert", icon: TrendingDown, text: "HDFCBANK downgraded to HOLD. Target revised to ₹1,600.", time: "2 hours ago", variant: "danger" as const },
  { type: "info", icon: Shield, text: "Risk check passed. Portfolio risk score: 32/100 (Low risk).", time: "3 hours ago", variant: "default" as const },
  { type: "info", icon: CheckCircle, text: "AI trust score updated: 78% (+5 vs last month). Factors stable.", time: "5 hours ago", variant: "default" as const },
  { type: "warning", icon: AlertTriangle, text: "Market regime shifting to SIDEWAYS. Consider reducing aggressive positions.", time: "6 hours ago", variant: "warning" as const },
  { type: "info", icon: Info, text: "New AI recommendation available for TCS. Check recommendations page.", time: "8 hours ago", variant: "default" as const },
];

const variantStyles: Record<string, string> = {
  success: "bg-success/10 border-success/20 text-success",
  warning: "bg-warning/10 border-warning/20 text-warning",
  danger: "bg-danger/10 border-danger/20 text-danger",
  default: "bg-primary/5 border-primary/10 text-primary",
};

export default function NotificationsPage() {
  return (
    <PageContainer>
      <SectionHeader
        title="Notifications"
        description="Alerts and notifications from your AI terminal"
        icon={<Bell size={20} className="text-primary" />}
      />
      <Card>
        <CardHeader>
          <CardTitle>Recent Alerts</CardTitle>
          <Badge variant="default">{notifications.length} new</Badge>
        </CardHeader>
        <CardContent>
          <div className="divide-y divide-border/50">
            {notifications.map((n, i) => {
              const Icon = n.icon;
              return (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.03 }}
                  className="flex items-start gap-4 py-4 first:pt-0 last:pb-0 group cursor-pointer"
                >
                  <div className={`w-9 h-9 rounded-lg border flex items-center justify-center shrink-0 ${variantStyles[n.variant]}`}>
                    <Icon size={16} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-foreground leading-relaxed">{n.text}</p>
                    <p className="text-[11px] text-muted mt-1">{n.time}</p>
                  </div>
                  <ArrowRight size={14} className="text-muted opacity-0 group-hover:opacity-100 transition-opacity mt-2" />
                </motion.div>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </PageContainer>
  );
}
