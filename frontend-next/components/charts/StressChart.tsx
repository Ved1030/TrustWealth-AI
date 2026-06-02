"use client";

import { BarChart, Bar, AreaChart, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "../ui/Card";

interface StressChartProps {
    data: { scenario: string; value: number }[]; // e.g. { scenario: "-10%", value: -1200 }
    isLoading?: boolean;
}

export const StressChart = ({ data, isLoading }: StressChartProps) => {
    if (isLoading) return <Card className="animate-pulse h-[400px]"></Card>;

    return (
        <Card className="h-[400px] w-full">
            <CardHeader>
                <CardTitle>Stress Test Simulation</CardTitle>
            </CardHeader>
            <CardContent className="h-[320px]">
                <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#334155" />
                        <XAxis dataKey="scenario" stroke="#94a3b8" />
                        <YAxis stroke="#94a3b8" />
                        <Tooltip
                            contentStyle={{ backgroundColor: "#1e293b", borderColor: "#334155", color: "#f8fafc" }}
                            cursor={{ fill: "#334155", opacity: 0.2 }}
                        />
                        <Bar dataKey="value" fill="#ef4444" radius={[4, 4, 0, 0]} />
                    </BarChart>
                </ResponsiveContainer>
            </CardContent>
        </Card>
    );
};
