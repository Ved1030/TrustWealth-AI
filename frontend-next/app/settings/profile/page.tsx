"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { User, Shield, Upload, Activity } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { PageContainer, SectionHeader } from "@/components/layout/PageContainer";
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from "@/components/ui/Card";
import { PortfolioUpload } from "@/components/portfolio/PortfolioUpload";

export default function ProfileSettingsPage() {
  const { user, updateProfile } = useAuth();
  const [name, setName] = useState("");
  const [riskTolerance, setRiskTolerance] = useState("moderate");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (user) {
      setName(user.name);
      setRiskTolerance(user.riskProfile || "moderate");
    }
  }, [user]);

  const saveProfile = async () => {
    setSaving(true);
    try {
      await updateProfile({ name, riskProfile: riskTolerance as any });
    } catch {}
    setSaving(false);
  };

  return (
    <PageContainer>
      <SectionHeader
        title="Profile & Portfolio"
        description="Manage your profile, risk preferences, and investment portfolio"
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1 space-y-6">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.05 }}
          >
            <Card hover={false}>
              <CardHeader>
                <CardTitle>Profile Information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <label className="text-[10px] font-semibold text-muted uppercase tracking-wider block mb-1.5">Name</label>
                  <input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full h-10 bg-background border border-border rounded-xl px-3 text-sm text-foreground placeholder-muted outline-none focus:border-primary/30 transition-all"
                    placeholder="Your name"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-semibold text-muted uppercase tracking-wider block mb-1.5">Email</label>
                  <input
                    value={user?.email || ""}
                    disabled
                    className="w-full h-10 bg-background border border-border rounded-xl px-3 text-sm text-muted-foreground outline-none cursor-not-allowed"
                  />
                </div>
              </CardContent>
              <CardFooter>
                <button
                  onClick={saveProfile}
                  disabled={saving}
                  className="h-9 px-5 rounded-lg bg-primary text-primary-foreground text-xs font-semibold hover:shadow-[0_0_20px_rgba(0,229,255,0.3)] disabled:opacity-50 transition-all cursor-pointer"
                >
                  {saving ? "Saving..." : "Save Changes"}
                </button>
              </CardFooter>
            </Card>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
          >
            <Card hover={false}>
              <CardHeader>
                <CardTitle>Risk Preferences</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <label className="text-[10px] font-semibold text-muted uppercase tracking-wider block mb-1.5">Risk Tolerance</label>
                  <select
                    value={riskTolerance}
                    onChange={(e) => setRiskTolerance(e.target.value)}
                    className="w-full h-10 bg-background border border-border rounded-xl px-3 text-sm text-foreground outline-none focus:border-primary/30 transition-all"
                  >
                    <option value="conservative">Conservative</option>
                    <option value="moderate">Moderate</option>
                    <option value="aggressive">Aggressive</option>
                  </select>
                </div>
                <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-primary/5 border border-primary/10">
                  <Shield size={12} className="text-primary shrink-0" />
                  <p className="text-[10px] text-muted-foreground">
                    Your risk profile affects all AI recommendations and portfolio analysis.
                  </p>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </div>

        <div className="lg:col-span-2 space-y-6">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
          >
            <Card hover={false}>
              <CardHeader>
                <div className="flex items-center gap-2">
                  <Upload size={16} className="text-primary" />
                  <CardTitle>Portfolio Upload & Management</CardTitle>
                </div>
              </CardHeader>
              <CardContent>
                <PortfolioUpload />
              </CardContent>
            </Card>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
          >
            <Card hover={false}>
              <CardHeader>
                <div className="flex items-center gap-2">
                  <Activity size={16} className="text-primary" />
                  <CardTitle>Portfolio Analytics Summary</CardTitle>
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-xs text-muted-foreground">
                  Upload your portfolio above to unlock AI-powered analytics including risk scoring,
                  diversification analysis, crash prediction, health assessment, and personalized recommendations.
                  Your portfolio data connects automatically with AI Doctor, Stress Testing, Recommendations,
                  Goal Planning, and Risk Center.
                </p>
              </CardContent>
            </Card>
          </motion.div>
        </div>
      </div>
    </PageContainer>
  );
}
