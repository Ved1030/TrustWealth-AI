"use client";

import { motion } from "framer-motion";
import { Trophy, Award, Zap, Star, Sparkles } from "lucide-react";
import type { Achievement } from "@/types/goals";

const achievementIcons: Record<string, typeof Trophy> = {
  trophy: Trophy,
  award: Award,
  zap: Zap,
  star: Star,
  sparkles: Sparkles,
};

export function GoalAchievementPredictor({ achievements }: { achievements: Achievement[] }) {
  if (!achievements?.length) return null;

  const unlocked = achievements.filter(a => a.unlocked).length;

  return (
    <div className="rounded-2xl border border-border glass p-6">
      <div className="flex items-center gap-2 mb-4">
        <Trophy size={16} className="text-warning" />
        <h3 className="text-sm font-bold text-foreground">Achievements</h3>
        <span className="text-[10px] font-mono text-muted-foreground ml-auto">{unlocked}/{achievements.length} unlocked</span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {achievements.map((achievement, i) => {
          const Icon = achievementIcons[achievement.icon] || Trophy;

          return (
            <motion.div
              key={achievement.id}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: i * 0.05 }}
              className={`rounded-xl border p-3.5 text-center transition-all duration-300 ${
                achievement.unlocked
                  ? "border-warning/20 bg-warning/[0.03]"
                  : "border-border/40 bg-white/[0.01] opacity-50"
              }`}
            >
              <div className={`flex justify-center mb-2 ${achievement.unlocked ? "" : "grayscale"}`}>
                <Icon size={20} className={achievement.unlocked ? "text-warning" : "text-muted"} />
              </div>
              <p className="text-[11px] font-bold text-foreground leading-tight mb-0.5">{achievement.title}</p>
              <p className="text-[9px] text-muted-foreground leading-tight">{achievement.description}</p>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
