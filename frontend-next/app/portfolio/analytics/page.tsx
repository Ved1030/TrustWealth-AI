"use client";

import { BarChart3, TrendingUp, Activity, PieChart } from "lucide-react";
import { PageContainer, SectionHeader } from "@/components/layout/PageContainer";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/Card";
import { MetricCard } from "@/components/ui/MetricCard";
import { PortfolioChart } from "@/components/charts/PortfolioChart";
import { AllocationChart } from "@/components/charts/AllocationChart";
import { VolatilityChart } from "@/components/charts/VolatilityChart";

const mockHistory = Array.from({ length: 90 }, (_, i) => {
  const date = new Date(2026, 1, 27 - i);
  return {
    date: date.toISOString().split("T")[0],
    price: 2850 + Math.sin(i * 0.1) * 150 + Math.random() * 50,
  };
}).reverse();

export default function PortfolioAnalyticsPage() {
  return (
    <PageContainer>
      <SectionHeader
        title="Portfolio Analytics"
        description="Deep portfolio performance and risk analytics"
        icon={<BarChart3 size={20} className="text-primary" />}
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          title="Total Return"
          value="+18.5%"
          subtitle="Year to date"
          trend="up"
          icon={TrendingUp}
          color="var(--success)"
        />
        <MetricCard
          title="Sharpe Ratio"
          value="1.85"
          subtitle="Risk-adjusted return"
          trend="up"
          color="var(--primary)"
          icon={Activity}
        />
        <MetricCard
          title="Alpha"
          value="2.4%"
          subtitle="vs benchmark"
          trend="up"
          color="var(--success)"
          icon={TrendingUp}
        />
        <MetricCard
          title="Beta"
          value="1.12"
          subtitle="Market correlation"
          trend="neutral"
          color="var(--warning)"
          icon={PieChart}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <PortfolioChart data={mockHistory} symbol="PORTFOLIO" />
        <AllocationChart />
      </div>

      <VolatilityChart />
    </PageContainer>
  );
}
