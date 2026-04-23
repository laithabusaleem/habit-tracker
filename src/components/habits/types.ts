import type { Habit, HabitLog } from "@prisma/client";

export type HabitWithMeta = Habit & {
  logs: HabitLog[];
  currentStreak: number;
  longestStreak: number;
};
