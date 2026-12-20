import type { BudgetGoal } from "@/lib/data/types";

export const FIXTURE_GOAL: BudgetGoal = {
  amount: 1_000_000,
  period: "monthly",
  thresholds: [75, 90, 100],
};
