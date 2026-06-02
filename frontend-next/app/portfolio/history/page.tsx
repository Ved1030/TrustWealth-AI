"use client";

import { useState } from "react";
import { History, ArrowUpRight, ArrowDownRight } from "lucide-react";
import { PageContainer, SectionHeader } from "@/components/layout/PageContainer";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { clsx } from "clsx";

interface Transaction {
  id: number;
  type: "buy" | "sell";
  symbol: string;
  shares: number;
  price: number;
  date: string;
  total: number;
}

const transactions: Transaction[] = [
  { id: 1, type: "buy", symbol: "RELIANCE", shares: 50, price: 2850, date: "2026-05-25", total: 142500 },
  { id: 2, type: "sell", symbol: "TCS", shares: 25, price: 4120, date: "2026-05-24", total: 103000 },
  { id: 3, type: "buy", symbol: "INFY", shares: 100, price: 1680, date: "2026-05-23", total: 168000 },
  { id: 4, type: "buy", symbol: "HDFCBANK", shares: 75, price: 1650, date: "2026-05-22", total: 123750 },
  { id: 5, type: "sell", symbol: "SBIN", shares: 40, price: 810, date: "2026-05-21", total: 32400 },
  { id: 6, type: "buy", symbol: "ICICIBANK", shares: 60, price: 1250, date: "2026-05-20", total: 75000 },
  { id: 7, type: "buy", symbol: "LT", shares: 30, price: 3650, date: "2026-05-19", total: 109500 },
  { id: 8, type: "sell", symbol: "ITC", shares: 200, price: 485, date: "2026-05-18", total: 97000 },
];

export default function PortfolioHistoryPage() {
  return (
    <PageContainer>
      <SectionHeader
        title="Portfolio History"
        description="Transaction history and portfolio activity log"
        icon={<History size={20} className="text-primary" />}
      />

      <Card>
        <CardHeader>
          <CardTitle>Recent Transactions</CardTitle>
          <Badge variant="primary">{transactions.length} entries</Badge>
        </CardHeader>
        <CardContent>
          <div className="space-y-1">
            {transactions.map((tx) => (
              <div
                key={tx.id}
                className="flex items-center justify-between p-3 rounded-xl hover:bg-white/[0.02] border border-transparent hover:border-border transition-all"
              >
                <div className="flex items-center gap-3">
                  <div className={clsx(
                    "w-9 h-9 rounded-lg flex items-center justify-center",
                    tx.type === "buy" ? "bg-success/10" : "bg-danger/10"
                  )}>
                    {tx.type === "buy"
                      ? <ArrowUpRight size={16} className="text-success" />
                      : <ArrowDownRight size={16} className="text-danger" />
                    }
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-foreground">{tx.symbol}</span>
                      <Badge variant={tx.type === "buy" ? "success" : "danger"}>
                        {tx.type.toUpperCase()}
                      </Badge>
                    </div>
                    <p className="text-xs text-muted">{tx.shares} shares @ ₹{tx.price.toLocaleString("en-IN")}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-sm font-bold text-foreground font-mono">
                    ₹{tx.total.toLocaleString("en-IN")}
                  </p>
                  <p className="text-[10px] text-muted">{tx.date}</p>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </PageContainer>
  );
}
