"use client";

import { useState } from "react";
import Link from "next/link";
import { useData } from "@/components/DataProvider";
import {
  budgetStatus,
  computeWrapStats,
  daysSince,
  monthRange,
} from "@/lib/data/selectors";
import { useNow } from "@/lib/useNow";
import AppFooter from "@/components/AppFooter";
import NgopiMark from "@/components/NgopiMark";
import ThemePicker from "@/components/ThemePicker";
import InstallAppButton from "@/components/InstallAppButton";
import Icon, { type IconName } from "@/components/Icon";
import { formatMoney } from "@/lib/format";

const TILES: { href: string; label: string; icon: IconName }[] = [
  { href: "/journal", label: "Journal", icon: "journal" },
  { href: "/beans", label: "Beans", icon: "beans" },
  { href: "/cafe", label: "Cafe Hop", icon: "cafe" },
  { href: "/brew", label: "Brew", icon: "brew" },
  { href: "/recipes", label: "Recipes", icon: "recipes" },
  { href: "/budget", label: "Budget", icon: "budget" },
  { href: "/gear", label: "Gear", icon: "gear" },
  { href: "/guide", label: "Guide", icon: "guide" },
  { href: "/wrap", label: "Wrap", icon: "wrap" },
];

export default function HomePage() {
  const { entries, goal, settings, storageError, loadDemoData } = useData();
  const now = useNow();
  const [budgetDismissed, setBudgetDismissed] = useState(false);
  const [backupDismissed, setBackupDismissed] = useState(false);

  const status = goal && now ? budgetStatus(entries, goal, now) : null;
  const showBudgetNudge =
    status !== null && status.topCrossed !== null && !budgetDismissed;

  const backupDays = now ? daysSince(settings.lastBackupAt, now) : null;
  const showBackupNudge =
    now !== null &&
    entries.length > 0 &&
    (backupDays === null || backupDays >= 30) &&
    !backupDismissed;

  const monthStats =
    now !== null
      ? computeWrapStats(entries, monthRange(now).start, monthRange(now).end)
      : null;

  return (
    <main className="mx-auto max-w-md space-y-6 px-4 py-6 pb-12">
      {/* Header */}
      <header className="flex items-center gap-2">
        <NgopiMark className="h-9 w-9 shrink-0" />
        <div className="min-w-0 flex-1">
          <h1 className="font-display text-2xl font-bold leading-tight tracking-tight text-ink">
            ngopi
          </h1>
          <p className="text-xs text-ink-subtle">your coffee journey</p>
        </div>
        <InstallAppButton />
        <Link
          href="/settings"
          aria-label="Settings"
          className="flex h-9 w-9 items-center justify-center rounded-xl border border-line text-ink-muted transition-colors duration-150 hover:bg-accent-soft hover:text-accent"
        >
          <Icon name="settings" size={18} />
        </Link>
        <ThemePicker />
      </header>

      {/* Storage warning */}
      {storageError && (
        <div
          className="rounded-2xl border bg-accent-soft px-3.5 py-3 text-xs"
          style={{ borderColor: "var(--phase-7)" }}
        >
          <p className="font-semibold text-ink">
            Local storage isn&apos;t available
          </p>
          <p className="mt-0.5 leading-relaxed text-ink-muted">
            {storageError} Export a backup from Settings before closing this
            tab.
          </p>
        </div>
      )}

      {/* Budget nudge */}
      {showBudgetNudge && status && (
        <div className="flex items-start gap-2 rounded-2xl border border-accent/30 bg-accent-soft px-3.5 py-3 text-sm text-ink">
          <div className="min-w-0 flex-1">
            <p className="font-semibold">
              {status.pct >= 100
                ? "You're over budget"
                : `${Math.round(status.pct)}% of your budget used`}
            </p>
            <p className="mt-0.5 text-xs leading-relaxed text-ink-muted">
              {status.pct >= 100
                ? `${formatMoney(status.spent, settings.currency)} of ${formatMoney(status.limit, settings.currency)} for ${status.periodLabel}.`
                : `${formatMoney(status.remaining, settings.currency)} left for ${status.periodLabel}.`}{" "}
              <Link href="/budget" className="font-medium text-accent underline-offset-2 hover:underline">
                View budget →
              </Link>
            </p>
          </div>
          <button
            type="button"
            onClick={() => setBudgetDismissed(true)}
            aria-label="Dismiss budget reminder"
            className="shrink-0 cursor-pointer p-1 text-ink-subtle hover:text-ink"
          >
            <Icon name="close" size={14} />
          </button>
        </div>
      )}

      {/* Backup nudge */}
      {showBackupNudge && (
        <div className="flex items-center gap-2 rounded-2xl border border-line bg-surface px-3.5 py-2.5 text-xs text-ink-muted">
          <div className="min-w-0 flex-1">
            {backupDays === null
              ? "You haven't backed up your journey yet."
              : `It's been ${backupDays} days since your last backup.`}{" "}
            <Link href="/settings" className="font-medium text-accent underline-offset-2 hover:underline">
              Back up →
            </Link>
          </div>
          <button
            type="button"
            onClick={() => setBackupDismissed(true)}
            aria-label="Dismiss backup reminder"
            className="shrink-0 cursor-pointer p-1 text-ink-subtle hover:text-ink"
          >
            <Icon name="close" size={14} />
          </button>
        </div>
      )}

      {/* Feature tiles */}
      <section aria-label="Features" className="grid grid-cols-3 gap-3">
        {TILES.map((tile) => (
          <Link
            key={tile.href}
            href={tile.href}
            className="group relative flex aspect-square flex-col items-center justify-center gap-2 rounded-3xl border border-line bg-surface p-3 transition-all duration-150 hover:border-accent/40 hover:bg-accent-soft active:scale-[0.98]"
          >
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-accent-soft text-accent transition-colors duration-150 group-hover:bg-accent group-hover:text-on-accent">
              <Icon name={tile.icon} size={26} />
            </span>
            <span className="text-xs font-semibold text-ink">
              {tile.label}
            </span>
            {tile.href === "/budget" && status && (
              <span className="absolute inset-x-3 bottom-2 h-1 overflow-hidden rounded-full bg-line-soft">
                <span
                  className="block h-full rounded-full"
                  style={{
                    width: `${Math.min(100, status.pct)}%`,
                    backgroundColor:
                      status.pct >= 100
                        ? "var(--phase-7)"
                        : status.pct >= 75
                          ? "var(--accent)"
                          : "var(--success)",
                  }}
                />
              </span>
            )}
          </Link>
        ))}
      </section>

      {/* First-run welcome */}
      {entries.length === 0 && (
        <section className="rounded-3xl border border-dashed border-line px-5 py-8 text-center">
          <NgopiMark className="mx-auto h-10 w-10" />
          <p className="mt-3 text-sm font-semibold text-ink">
            Your coffee journey starts here.
          </p>
          <p className="mt-1 text-xs leading-relaxed text-ink-subtle">
            Log a bean, a cafe visit, or a brew — or load a sample journey to
            explore first.
          </p>
          <button
            type="button"
            onClick={() => void loadDemoData()}
            className="mt-4 cursor-pointer rounded-xl bg-accent px-4 py-2.5 text-sm font-semibold text-on-accent transition-colors hover:bg-accent-strong"
          >
            Try the sample journey
          </button>
        </section>
      )}

      {/* This month summary */}
      {monthStats && entries.length > 0 && (
        <Link
          href="/wrap"
          className="block rounded-3xl border border-line bg-surface p-4 transition-colors hover:border-accent/40"
        >
          <div className="flex items-center justify-between">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-ink-subtle">
              This month
            </p>
            <span className="text-xs text-accent">See your wrap →</span>
          </div>
          <div className="mt-2 flex items-end justify-between gap-3">
            <div>
              <p className="font-display text-xl font-bold text-ink tabular-nums">
                {formatMoney(monthStats.totalSpent, settings.currency)}
              </p>
              <p className="text-xs text-ink-subtle">
                {monthStats.brews} brew{monthStats.brews !== 1 ? "s" : ""} ·{" "}
                {monthStats.cafeVisits} cafe visit
                {monthStats.cafeVisits !== 1 ? "s" : ""}
              </p>
            </div>
            {status && (
              <div className="text-right">
                <p className="text-xs font-semibold text-ink tabular-nums">
                  {Math.round(status.pct)}%
                </p>
                <p className="text-[10px] text-ink-subtle">of budget</p>
              </div>
            )}
          </div>
          {status && (
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-line-soft">
              <div
                className="h-full rounded-full transition-[width] duration-300"
                style={{
                  width: `${Math.min(100, status.pct)}%`,
                  backgroundColor:
                    status.pct >= 100
                      ? "var(--phase-7)"
                      : status.pct >= 75
                        ? "var(--accent)"
                        : "var(--success)",
                }}
              />
            </div>
          )}
        </Link>
      )}

      <AppFooter />
    </main>
  );
}
