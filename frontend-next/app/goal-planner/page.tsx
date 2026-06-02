"use client";

import React, { useState } from "react";
import { simulateGoal } from "../../services/goal";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { PageContainer, SectionHeader } from "@/components/layout/PageContainer";
import { Card, CardContent } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Target, Clock, DollarSign, Sparkles, TrendingUp } from "lucide-react";
import { GoalPlannerDashboard } from "@/components/goals/GoalPlannerDashboard";
import { useGoalIntelligence } from "@/hooks/useGoalIntelligence";
import { useAuth } from "@/context/AuthContext";

export default function GoalPlannerPage() {
  const { user } = useAuth();
  const userId = String(user?.id ?? "guest");
  const { freedomScore, successScore, monthlyGap, coachSummary, loading: dashboardLoading } = useGoalIntelligence(userId);
  const goals: any[] = []; // TODO: fetch from useGoals hook when available

  const [target, setTarget] = useState<number>(100000);
  const [period, setPeriod] = useState<number>(10);
  const [monthly, setMonthly] = useState<number>(500);
  const [loading, setLoading] = useState(false);
  const [mockData, setMockData] = useState<any[]>([]);

  const handleSimulate = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await simulateGoal("GENERAL", target, period, monthly);
      const data = [];
      let current = 0;
      for (let i = 0; i <= period; i++) {
        data.push({
          year: `Year ${i}`,
          amount: current,
        });
        current += (monthly * 12) * 1.08;
      }
      setMockData(data);
    } catch (err) {
      console.error(err);
      alert("Data temporarily unavailable");
    } finally {
      setLoading(false);
    }
  };

  return (
    <PageContainer>
      {/* Dashboard Header */}
      <SectionHeader
        title="Goal Planner"
        description="AI-powered goal intelligence & wealth projection"
        icon={<Sparkles size={18} className="text-primary" />}
      />

      {/* =============================================== */}
      {/* REDESIGNED DASHBOARD TOP SECTION               */}
      {/* =============================================== */}
      <div className="mb-6">
        <GoalPlannerDashboard
          freedomScore={freedomScore}
          successScore={successScore}
          monthlyGap={monthlyGap}
          coachSummary={coachSummary}
          goals={goals}
          loading={dashboardLoading}
        />
      </div>

      {/* Simulation Section */}
      <div className="flex items-center gap-3 mb-4">
        <div className="w-8 h-8 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center shrink-0">
          <TrendingUp size={14} className="text-primary" />
        </div>
        <div>
          <h2 className="text-base font-bold text-foreground tracking-tight">Wealth Projection</h2>
          <p className="text-xs text-muted-foreground">Simulate your long-term wealth trajectory</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 card-analytics">
        <Card className="h-fit">
          <CardContent>
            <form onSubmit={handleSimulate} className="space-y-5">
              <div className="space-y-2">
                <label className="block text-xs font-mono uppercase tracking-widest text-muted-foreground">
                  Target Amount (₹)
                </label>
                <Input
                  type="number"
                  value={target}
                  onChange={e => setTarget(Number(e.target.value))}
                  icon={<Target size={16} />}
                />
              </div>
              <div className="space-y-2">
                <label className="block text-xs font-mono uppercase tracking-widest text-muted-foreground">
                  Investment Period (Years)
                </label>
                <Input
                  type="number"
                  value={period}
                  onChange={e => setPeriod(Number(e.target.value))}
                  icon={<Clock size={16} />}
                />
              </div>
              <div className="space-y-2">
                <label className="block text-xs font-mono uppercase tracking-widest text-muted-foreground">
                  Monthly Investment (₹)
                </label>
                <Input
                  type="number"
                  value={monthly}
                  onChange={e => setMonthly(Number(e.target.value))}
                  icon={<DollarSign size={16} />}
                />
              </div>

              <Button type="submit" loading={loading} className="w-full" size="lg">
                {loading ? "Simulating..." : "Simulate Projection"}
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2 min-h-[400px]">
          <CardContent className="h-full p-6">
            {mockData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={mockData}>
                  <defs>
                    <linearGradient id="colorAmount" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="var(--primary)" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="var(--primary)" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                  <XAxis dataKey="year" stroke="var(--muted)" tick={{ fill: "var(--muted-foreground)", fontSize: 12 }} />
                  <YAxis stroke="var(--muted)" tick={{ fill: "var(--muted-foreground)", fontSize: 12 }} />
                  <Tooltip contentStyle={{ backgroundColor: "var(--card)", borderColor: "var(--border)", color: "var(--foreground)" }} />
                  <Area type="monotone" dataKey="amount" stroke="var(--primary)" fillOpacity={1} fill="url(#colorAmount)" strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="w-full h-full flex items-center justify-center font-mono text-muted tracking-widest border border-dashed border-border rounded-xl">
                AWAITING SIMULATION PARAMETERS
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </PageContainer>
  );
}
