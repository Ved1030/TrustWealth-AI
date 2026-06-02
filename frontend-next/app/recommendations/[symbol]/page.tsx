"use client";

import { PageContainer, SectionHeader } from "@/components/layout/PageContainer";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/Card";
import { RecommendationCard } from "@/components/ai/RecommendationCard";
import { TrendingUp, ArrowLeft } from "lucide-react";
import { useParams } from "next/navigation";
import Link from "next/link";

const stockData: Record<string, { rec: "BUY" | "SELL" | "HOLD"; conf: number; reason: string }> = {
  RELIANCE: { rec: "BUY", conf: 87, reason: "Strong quarterly earnings, positive momentum in retail and Jio segments, technical breakout above resistance." },
  TCS: { rec: "HOLD", conf: 62, reason: "Stable growth but valuations are elevated. Wait for better entry point near support levels." },
  HDFCBANK: { rec: "BUY", conf: 81, reason: "Improving asset quality, strong deposit growth, and attractive valuation post-correction." },
  INFY: { rec: "SELL", conf: 73, reason: "Weak demand outlook in US markets, margin pressure from wage hikes, and downgrade risk." },
};

export default function SymbolRecommendationPage() {
  const params = useParams();
  const symbol = (params.symbol as string)?.toUpperCase();
  const data = stockData[symbol];

  return (
    <PageContainer>
      <SectionHeader
        title={`${symbol} — AI Analysis`}
        description="Detailed AI recommendation and analysis"
        icon={<TrendingUp size={20} className="text-primary" />}
        action={
          <Link
            href="/recommendations"
            className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft size={14} />
            Back to recommendations
          </Link>
        }
      />
      {data ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            <RecommendationCard
              symbol={symbol}
              recommendation={data.rec}
              confidence={data.conf}
              reason={data.reason}
            />
          </div>
          <Card>
            <CardHeader>
              <CardTitle>Analysis Details</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-center h-48 text-muted">
                <div className="text-center">
                  <p className="text-sm">Detailed analysis charts</p>
                  <p className="text-xs text-muted-foreground mt-1">Coming soon</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      ) : (
        <Card>
          <CardContent>
            <div className="flex items-center justify-center h-48 text-muted">
              <p className="text-sm">No analysis available for {symbol}</p>
            </div>
          </CardContent>
        </Card>
      )}
    </PageContainer>
  );
}
