import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { AuthProvider } from "@/context/AuthContext";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains",
});

export const metadata: Metadata = {
  title: "TrustWealth AI | AI-Powered Wealth Intelligence Platform",
  description:
    "Institutional-grade AI-powered portfolio intelligence platform with real-time risk analysis, sentiment monitoring, crash prediction, and smart recommendations. Transform your investment strategy with machine learning.",
  keywords: [
    "AI",
    "portfolio",
    "finance",
    "stock analysis",
    "risk management",
    "TrustWealth",
    "hedge fund",
    "investment",
    "machine learning",
    "wealth management",
  ],
  openGraph: {
    title: "TrustWealth AI | AI-Powered Wealth Intelligence",
    description:
      "Institutional-grade market intelligence for everyone. AI-powered portfolio analysis, risk management, and investment recommendations.",
    type: "website",
    siteName: "TrustWealth AI",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <body
        className={`${inter.variable} ${jetbrainsMono.variable} font-sans antialiased`}
        suppressHydrationWarning
      >
        <AuthProvider>
          <DashboardLayout>{children}</DashboardLayout>
        </AuthProvider>
      </body>
    </html>
  );
}
