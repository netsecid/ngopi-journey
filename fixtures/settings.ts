import type { AppSettings } from "@/lib/data/types";

export const FIXTURE_SETTINGS: AppSettings = {
  currency: "IDR",
  // Older than 30 days so the backup nudge is visible in the demo.
  lastBackupAt: "2026-11-01T08:00:00",
  browserNotifications: false,
};
