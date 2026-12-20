"use client";

import { useRef, useState } from "react";
import {
  useData,
  type DataSnapshot,
} from "@/components/DataProvider";
import AppFooter from "@/components/AppFooter";
import AppHeader from "@/components/AppHeader";
import DeleteButton from "@/components/DeleteButton";
import Icon from "@/components/Icon";
import { labelClass, selectClass } from "@/components/formStyles";
import { CURRENCIES, type JournalEntry } from "@/lib/data/types";
import type { SavedRecipe } from "@/lib/types";
import { parseRecipesImport } from "@/lib/recipes";
import { daysSince } from "@/lib/data/selectors";
import { useNow } from "@/lib/useNow";
import { formatDateLong, formatMoney } from "@/lib/format";

export default function SettingsPage() {
  const {
    entries,
    recipes,
    goal,
    settings,
    storageError,
    updateSettings,
    importData,
    loadDemoData,
    clearAllData,
  } = useData();
  const now = useNow();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [status, setStatus] = useState<string | null>(null);

  const backupDays = now ? daysSince(settings.lastBackupAt, now) : null;

  const flash = (message: string) => {
    setStatus(message);
    setTimeout(() => setStatus(null), 4000);
  };

  const handleExport = () => {
    const exportedAt = new Date().toISOString();
    const payload = {
      app: "ngopi",
      version: 2,
      exportedAt,
      entries,
      recipes,
      goal,
      settings: { ...settings, lastBackupAt: exportedAt },
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `ngopi-backup-${exportedAt.slice(0, 10)}.json`;
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    updateSettings({ lastBackupAt: exportedAt });
    flash("Backup downloaded.");
  };

  const handleImportFile = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const snapshot = parseBackup(String(reader.result ?? ""));
      if (!snapshot) {
        flash("That file doesn't look like an ngopi backup.");
        return;
      }
      void importData(snapshot)
        .then(() => {
          flash(
            `✓ Imported ${snapshot.entries.length} entries and ${snapshot.recipes.length} recipes.`
          );
        })
        .catch(() => flash("Could not save the imported backup."));
    };
    reader.onerror = () => flash("Could not read that file.");
    reader.readAsText(file);
  };

  return (
    <main className="mx-auto max-w-md space-y-5 px-4 py-6 pb-12">
      <AppHeader title="Settings" subtitle="Backup, currency & preferences" />

      {status && (
        <div className="rounded-xl bg-ink py-2.5 text-center text-sm text-on-ink">
          {status}
        </div>
      )}

      {storageError && (
        <div
          className="rounded-2xl border bg-accent-soft px-3.5 py-3 text-xs"
          style={{ borderColor: "var(--phase-7)" }}
        >
          <p className="font-semibold text-ink">Saving isn&apos;t available</p>
          <p className="mt-0.5 leading-relaxed text-ink-muted">
            {storageError}
          </p>
        </div>
      )}

      {/* Local-first info */}
      <section className="space-y-1.5 rounded-3xl border border-line bg-accent-soft/40 p-4">
        <p className="flex items-center gap-1.5 text-xs font-semibold text-ink">
          <Icon name="check" size={14} className="text-accent" />
          Stored on this device only
        </p>
        <p className="text-xs leading-relaxed text-ink-muted">
          Your journey lives in this browser&apos;s IndexedDB — no account, no
          server. Export a backup to move it to another device or keep it safe
          if this browser&apos;s data is cleared.
        </p>
      </section>

      {/* Currency */}
      <section className="space-y-3 rounded-3xl border border-line bg-surface p-5">
        <h2 className="text-sm font-semibold text-ink">Currency</h2>
        <div>
          <label className={labelClass}>Display currency</label>
          <select
            value={settings.currency}
            onChange={(e) => updateSettings({ currency: e.target.value })}
            className={selectClass}
          >
            {CURRENCIES.map((c) => (
              <option key={c.code} value={c.code}>
                {c.label}
              </option>
            ))}
          </select>
        </div>
        <p className="text-xs text-ink-subtle">
          Sample: {formatMoney(760000, settings.currency)} — applied to every
          amount in the app.
        </p>
      </section>

      {/* Backup */}
      <section className="space-y-3 rounded-3xl border border-line bg-surface p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-ink">Backup & restore</h2>
            <p className="mt-0.5 text-xs text-ink-subtle">
              {settings.lastBackupAt
                ? `Last backup: ${formatDateLong(settings.lastBackupAt)}`
                : "You haven't backed up yet."}
              {backupDays !== null && backupDays >= 30 && (
                <span className="ml-1 font-medium text-accent">
                  ({backupDays} days ago)
                </span>
              )}
            </p>
          </div>
          <span className="shrink-0 rounded-full border border-line-soft bg-accent-soft px-2.5 py-1 text-[10px] font-semibold text-accent">
            {entries.length} entries · {recipes.length} recipes
          </span>
        </div>

        <p className="text-xs leading-relaxed text-ink-subtle">
          The backup file includes your journal, recipes, budget goal, and
          settings.
        </p>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={handleExport}
            className="flex-1 cursor-pointer rounded-xl bg-accent py-3 text-sm font-semibold text-on-accent transition-colors hover:bg-accent-strong"
          >
            Export backup
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex-1 cursor-pointer rounded-xl border border-line py-3 text-sm font-semibold text-ink-muted transition-colors hover:bg-accent-soft hover:text-accent"
          >
            Import backup
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            className="hidden"
            onChange={handleImportFile}
          />
        </div>
      </section>

      {/* Appearance */}
      <section className="space-y-2 rounded-3xl border border-line bg-surface p-5">
        <h2 className="text-sm font-semibold text-ink">Appearance</h2>
        <p className="flex items-center gap-2 text-xs text-ink-muted">
          <Icon name="settings" size={14} className="text-accent" />
          Change the palette with the theme button in any header.
        </p>
      </section>

      {/* Sample data & reset */}
      <section className="space-y-2.5 rounded-3xl border border-line bg-surface p-5">
        <h2 className="text-sm font-semibold text-ink">Sample data & reset</h2>
        <p className="text-xs leading-relaxed text-ink-subtle">
          Load a sample journey to explore every screen, or clear everything
          and start fresh. Both replace what&apos;s currently stored.
        </p>
        <div className="flex flex-col gap-2">
          <DeleteButton
            label="Load sample journey"
            confirmLabel="Tap again to replace with sample data"
            onDelete={() => {
              void loadDemoData()
                .then(() => flash("Sample journey loaded."))
                .catch(() => flash("Could not load the sample journey."));
            }}
          />
          <DeleteButton
            label="Clear all data"
            confirmLabel="Tap again to erase everything"
            onDelete={() => {
              void clearAllData()
                .then(() => flash("All data cleared."))
                .catch(() => flash("Could not clear data."));
            }}
          />
        </div>
      </section>

      <AppFooter />
    </main>
  );
}

/** Validate and coerce an imported backup JSON into a DataSnapshot. */
function parseBackup(text: string): DataSnapshot | null {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return null;
  }
  if (!data || typeof data !== "object") return null;
  const raw = data as Record<string, unknown>;
  if (!Array.isArray(raw.entries)) return null;

  const entries = raw.entries.filter(
    (entry): entry is JournalEntry =>
      !!entry &&
      typeof entry === "object" &&
      typeof (entry as { id?: unknown }).id === "string" &&
      ["beans", "cafe", "brew", "gear"].includes(
        String((entry as { type?: unknown }).type)
      )
  );

  let recipes: SavedRecipe[] = [];
  if (Array.isArray(raw.recipes) && raw.recipes.length > 0) {
    const parsed = parseRecipesImport(JSON.stringify(raw.recipes));
    if (parsed.ok) recipes = parsed.recipes;
  }

  const rawGoal = raw.goal as Record<string, unknown> | null | undefined;
  const goal =
    rawGoal &&
    typeof rawGoal.amount === "number" &&
    (rawGoal.period === "monthly" || rawGoal.period === "weekly")
      ? {
          amount: rawGoal.amount,
          period: rawGoal.period as "monthly" | "weekly",
          thresholds: Array.isArray(rawGoal.thresholds)
            ? (rawGoal.thresholds.filter(
                (t): t is number => typeof t === "number"
              ) as number[])
            : [75, 90, 100],
        }
      : null;

  const rawSettings = (raw.settings ?? {}) as Record<string, unknown>;
  return {
    entries,
    recipes,
    goal,
    settings: {
      currency:
        typeof rawSettings.currency === "string" ? rawSettings.currency : "IDR",
      lastBackupAt:
        typeof rawSettings.lastBackupAt === "string"
          ? rawSettings.lastBackupAt
          : null,
      browserNotifications:
        typeof rawSettings.browserNotifications === "boolean"
          ? rawSettings.browserNotifications
          : false,
    },
  };
}
