"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Zap, AlertTriangle, Shield } from "lucide-react";
import { PageContainer, SectionHeader } from "@/components/layout/PageContainer";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { MetricCard } from "@/components/ui/MetricCard";
import { getStressTest, StressReport } from "@/services/stress";

export default function StressTestPage() {
  const [symbol, setSymbol] = useState("PORTFOLIO");
  const [report, setReport] = useState<StressReport | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const runTest = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const data = await getStressTest(symbol);
      setReport(data);
    } catch (err: any) {
      setError(err.message || "Failed to run stress test");
    } finally {
      setLoading(false);
    }
  };

  return (
    <PageContainer>
      <SectionHeader
        title="Stress Test Engine"
        description="Market crash simulation and scenario analysis"
        icon={<Zap size={20} className="text-danger" />}
      />

      <Card className="border-danger/20">
        <CardContent>
          <form onSubmit={runTest} className="flex flex-col sm:flex-row gap-4 items-start sm:items-center">
            <div className="flex-1">
              <div className="relative">
                <input
                  type="text"
                  className="w-full h-12 bg-background border border-danger/30 rounded-xl px-4 text-foreground font-mono uppercase focus:outline-none focus:border-danger tracking-widest placeholder-muted-foreground"
                  placeholder="Target Symbol / PORTFOLIO"
                  value={symbol}
                  onChange={e => setSymbol(e.target.value)}
                />
              </div>
            </div>
            <Button
              type="submit"
              variant="danger"
              size="md"
              loading={loading}
            >
              {loading ? "Simulating..." : "Initiate Crash"}
            </Button>
            <Badge variant="danger">SIMULATION</Badge>
          </form>
        </CardContent>
      </Card>

      {error && (
        <div className="bg-danger/10 border border-danger/30 text-danger p-6 rounded-xl font-mono text-center tracking-widest uppercase">
          {error} — Data temporarily unavailable
        </div>
      )}

      {report && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <MetricCard
              title="Max Drawdown"
              value={`-${report.drawdown}%`}
              subtitle="Worst case scenario"
              trend="down"
              color="var(--danger)"
              icon={AlertTriangle}
            />
            <MetricCard
              title="VaR (95%)"
              value={`${(report.drawdown * 0.7).toFixed(1)}%`}
              subtitle="Value at Risk"
              trend="down"
              color="var(--warning)"
              icon={Shield}
            />
            <MetricCard
              title="Recovery Time"
              value="18 months"
              subtitle="Estimated"
              trend="neutral"
              color="var(--primary)"
              icon={Zap}
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <Card className="border-danger/30">
              <CardHeader>
                <CardTitle>Worst Case Scenario</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-danger/80 font-medium leading-relaxed">
                  {report.worst_case}
                </p>
                <div className="absolute top-0 right-0 w-32 h-32 bg-danger opacity-10 blur-3xl pointer-events-none" />
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <div className="flex items-center gap-2">
                  <CardTitle className="text-primary">AI Stress Report</CardTitle>
                </div>
              </CardHeader>
              <CardContent>
                <div className="border-l border-primary/20 pl-4 py-2">
                  <p className="text-muted-foreground font-medium whitespace-pre-line leading-relaxed">
                    {report.ai_report}
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>
        </>
      )}
    </PageContainer>
  );
}
