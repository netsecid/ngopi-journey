"use client";

import { useEffect, useMemo, useState } from "react";
import { useData } from "@/components/DataProvider";
import AppFooter from "@/components/AppFooter";
import AppHeader from "@/components/AppHeader";
import BottomSheet from "@/components/BottomSheet";
import DeleteButton from "@/components/DeleteButton";
import EntryCard from "@/components/EntryCard";
import NumericInput from "@/components/NumericInput";
import Icon from "@/components/Icon";
import {
  labelClass,
  primaryButtonClass,
} from "@/components/formStyles";
import type { BudgetGoal } from "@/lib/data/types";
import {
  budgetStatus,
  filterByRange,
  spendBreakdown,
  sortEntriesDesc,
} from "@/lib/data/selectors";
import { useNow } from "@/lib/useNow";
import { formatMoney } from "@/lib/format";

const THRESHOLD_OPTIONS = [75, 90, 100];

function progressColor(pct: number): string {
  if (pct >= 100) return "var(--phase-7)";
  if (pct >= 75) return "var(--accent)";
  return "var(--success)";
}

export default function BudgetPage() {
  const { entries, goal, settings, setGoal, updateSettings } = useData();
  const now = useNow();
  const [sheetOpen, setSheetOpen] = useState(false);
  const [notifyMsg, setNotifyMsg] = useState<string | null>(null);

  const status = goal && now ? budgetStatus(entries, goal, now) : null;

  const rangeEntries = useMemo(() => {
    if (!status) return [];
    return sortEntriesDesc(
      filterByRange(entries, status.range.start, status.range.end)
    );
  }, [entries, status]);

  const breakdown = useMemo(() => spendBreakdown(rangeEntries), [rangeEntries]);

  const enableNotifications = async () => {
    if (typeof Notification === "undefined") {
      setNotifyMsg("This browser doesn't support notifications.");
      return;
    }
    if (Notification.permission === "denied") {
      updateSettings({ browserNotifications: false });
      setNotifyMsg(
        "Notifications are blocked in this browser's site settings — in-app nudges still work."
      );
      return;
    }
    if (Notification.permission === "granted") {
      // Flipping this setting lets DataProvider announce the current
      // threshold (if crossed) and every new one while the app is open.
      updateSettings({ browserNotifications: true });
      setNotifyMsg("Browser alerts are on.");
      return;
    }
    try {
      const permission = await Notification.requestPermission();
      if (permission === "granted") {
        updateSettings({ browserNotifications: true });
        setNotifyMsg("Browser alerts are on.");
      } else {
        updateSettings({ browserNotifications: false });
        setNotifyMsg(
          "Notifications were blocked — in-app nudges still work."
        );
      }
    } catch {
      setNotifyMsg("Couldn't request notification permission.");
    }
  };

  return (
    <main className="mx-auto max-w-md space-y-5 px-4 py-6 pb-12">
      <AppHeader
        title="Budget"
        subtitle="Your coffee spending plan"
        action={
          goal ? (
            <button
              type="button"
              onClick={() => setSheetOpen(true)}
              className="shrink-0 cursor-pointer rounded-xl border border-line px-3 py-2 text-xs font-semibold text-ink-muted transition-colors hover:bg-accent-soft hover:text-accent"
            >
              Edit
            </button>
          ) : undefined
        }
      />

      {!goal ? (
        <div className="rounded-3xl border border-dashed border-line px-5 py-12 text-center">
          <Icon name="budget" size={32} className="mx-auto text-accent" />
          <p className="mt-3 text-sm font-semibold text-ink">
            No budget set yet.
          </p>
          <p className="mt-1 text-xs text-ink-subtle">
            Set a monthly or weekly limit and we&apos;ll track beans, cafe
            visits, and gear against it.
          </p>
          <button
            type="button"
            onClick={() => setSheetOpen(true)}
            className="mt-4 cursor-pointer rounded-xl bg-accent px-4 py-2.5 text-sm font-semibold text-on-accent transition-colors hover:bg-accent-strong"
          >
            Set a budget
          </button>
        </div>
      ) : !status ? (
        <div className="h-40 animate-pulse rounded-3xl border border-line bg-surface" />
      ) : (
        <>
          {/* Main budget card */}
          <section className="space-y-4 rounded-3xl border border-line bg-surface p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-ink-subtle">
                  {goal.period === "weekly" ? "Weekly budget" : "Monthly budget"}
                </p>
                <p className="mt-0.5 text-sm text-ink-muted">
                  {status.periodLabel}
                </p>
              </div>
              <span
                className="rounded-full px-2.5 py-1 text-xs font-semibold tabular-nums text-on-accent"
                style={{ backgroundColor: progressColor(status.pct) }}
              >
                {Math.round(status.pct)}%
              </span>
            </div>

            <div>
              <p className="font-display text-3xl font-bold tabular-nums text-ink">
                {formatMoney(status.spent, settings.currency)}
              </p>
              <p className="text-xs text-ink-subtle">
                of {formatMoney(status.limit, settings.currency)} ·{" "}
                {status.remaining >= 0
                  ? `${formatMoney(status.remaining, settings.currency)} left`
                  : `${formatMoney(Math.abs(status.remaining), settings.currency)} over`}
              </p>
            </div>

            <div className="h-2.5 overflow-hidden rounded-full bg-line-soft">
              <div
                className="h-full rounded-full transition-[width] duration-300"
                style={{
                  width: `${Math.min(100, status.pct)}%`,
                  backgroundColor: progressColor(status.pct),
                }}
              />
            </div>

            {/* Threshold markers */}
            <div className="flex items-center justify-between text-[10px] text-ink-subtle">
              {goal.thresholds.map((threshold) => {
                const reached = status.pct >= threshold;
                return (
                  <span
                    key={threshold}
                    className={`inline-flex items-center gap-1 ${
                      reached ? "font-semibold text-accent" : ""
                    }`}
                  >
                    <span
                      className={`inline-block h-1.5 w-1.5 rounded-full ${
                        reached ? "bg-accent" : "bg-line"
                      }`}
                    />
                    {threshold}%
                  </span>
                );
              })}
            </div>

            {/* Nudge */}
            {status.topCrossed !== null && (
              <div
                className="rounded-2xl border px-3.5 py-3 text-xs leading-relaxed"
                style={{
                  borderColor: `${progressColor(status.pct)}55`,
                  backgroundColor:
                    status.pct >= 100 ? "var(--accent-soft)" : "var(--accent-soft)",
                }}
              >
                <p className="font-semibold text-ink">
                  {status.pct >= 100
                    ? `Over budget by ${formatMoney(Math.abs(status.remaining), settings.currency)}.`
                    : `Heads up — you've crossed ${status.topCrossed}% of this budget.`}
                </p>
                <p className="mt-0.5 text-ink-muted">
                  {status.pct >= 100
                    ? "Consider pausing bean or cafe purchases until next period."
                    : `${formatMoney(status.remaining, settings.currency)} still available for ${status.periodLabel}.`}
                </p>
              </div>
            )}
          </section>

          {/* Breakdown */}
          <section className="space-y-3 rounded-3xl border border-line bg-surface p-5">
            <h2 className="text-sm font-semibold text-ink">Where it went</h2>
            {(
              [
                ["beans", "Beans"],
                ["cafe", "Cafe Hop"],
                ["gear", "Gear"],
              ] as const
            ).map(([key, label]) => {
              const amount = breakdown[key];
              const share =
                breakdown.total > 0 ? (amount / breakdown.total) * 100 : 0;
              return (
                <div key={key} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-ink-muted">{label}</span>
                    <span className="font-medium tabular-nums text-ink">
                      {formatMoney(amount, settings.currency)}
                      <span className="ml-1.5 text-ink-subtle">
                        {Math.round(share)}%
                      </span>
                    </span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-line-soft">
                    <div
                      className="h-full rounded-full bg-accent"
                      style={{ width: `${share}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </section>

          {/* Recent spending this period */}
          {rangeEntries.length > 0 && (
            <section className="space-y-2">
              <h2 className="px-1 text-[10px] font-semibold uppercase tracking-wider text-ink-subtle">
                Spending in this period
              </h2>
              {rangeEntries.slice(0, 6).map((entry) => (
                <EntryCard key={entry.id} entry={entry} />
              ))}
              {rangeEntries.length > 6 && (
                <p className="text-center text-[11px] text-ink-subtle">
                  +{rangeEntries.length - 6} more
                </p>
              )}
            </section>
          )}

          {/* Reminder settings */}
          <section className="space-y-2 rounded-3xl border border-line bg-surface p-5">
            <h2 className="text-sm font-semibold text-ink">Reminders</h2>
            <p className="text-xs leading-relaxed text-ink-subtle">
              In-app nudges appear on Home and here whenever you cross a
              threshold. Browser alerts fire while the app is open when a new
              threshold is crossed — true push when closed needs a backend.
            </p>
            {settings.browserNotifications ? (
              <button
                type="button"
                onClick={() => {
                  updateSettings({ browserNotifications: false });
                  setNotifyMsg("Browser alerts turned off.");
                }}
                className="cursor-pointer rounded-xl border border-line px-3 py-2 text-xs font-medium text-ink-muted transition-colors hover:bg-accent-soft"
              >
                Turn off browser alerts
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void enableNotifications()}
                className="cursor-pointer rounded-xl border border-accent/30 px-3 py-2 text-xs font-semibold text-accent transition-colors hover:bg-accent hover:text-on-accent"
              >
                Enable browser alerts
              </button>
            )}
            {notifyMsg && (
              <p className="text-[11px] text-ink-subtle">{notifyMsg}</p>
            )}
          </section>
        </>
      )}

      <BottomSheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title={goal ? "Edit budget" : "Set a budget"}
        subtitle="A limit per month or week, with reminder thresholds."
      >
        <BudgetGoalForm
          key={goal ? `${goal.amount}-${goal.period}` : "new"}
          initial={goal}
          currency={settings.currency}
          onSave={(next) => {
            setGoal(next);
            setSheetOpen(false);
          }}
          onRemove={
            goal
              ? () => {
                  setGoal(null);
                  setSheetOpen(false);
                }
              : undefined
          }
        />
      </BottomSheet>

      <AppFooter />
    </main>
  );
}

function BudgetGoalForm({
  initial,
  currency,
  onSave,
  onRemove,
}: {
  initial: BudgetGoal | null;
  currency: string;
  onSave: (goal: BudgetGoal) => void;
  onRemove?: () => void;
}) {
  const [amount, setAmount] = useState(initial?.amount ?? 1_000_000);
  const [period, setPeriod] = useState<BudgetGoal["period"]>(
    initial?.period ?? "monthly"
  );
  const [thresholds, setThresholds] = useState<number[]>(
    initial?.thresholds ?? [75, 90, 100]
  );

  const toggleThreshold = (value: number) => {
    setThresholds((current) =>
      current.includes(value)
        ? current.filter((v) => v !== value)
        : [...current, value].sort((a, b) => a - b)
    );
  };

  const valid = amount > 0;

  return (
    <form
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault();
        if (!valid) return;
        onSave({
          amount,
          period,
          thresholds:
            thresholds.length > 0 ? thresholds : [100],
        });
      }}
    >
      <div>
        <label className={labelClass}>Budget amount ({currency})</label>
        <NumericInput
          value={amount}
          onChange={setAmount}
          min={1}
          ariaLabel="Budget amount"
          className="w-full rounded-xl border border-line bg-surface px-4 py-3 text-base text-ink transition-shadow focus:border-transparent focus:outline-none focus:ring-2 focus:ring-accent"
        />
      </div>

      <div>
        <label className={labelClass}>Period</label>
        <div className="flex overflow-hidden rounded-xl border border-line bg-surface">
          {(["monthly", "weekly"] as const).map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setPeriod(p)}
              aria-pressed={period === p}
              className={`flex-1 cursor-pointer py-3 text-sm font-semibold transition-colors ${
                period === p
                  ? "bg-accent text-on-accent"
                  : "text-ink-muted hover:bg-accent-soft"
              }`}
            >
              {p === "monthly" ? "Monthly" : "Weekly"}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className={labelClass}>Remind me at</label>
        <div className="flex gap-2">
          {THRESHOLD_OPTIONS.map((value) => {
            const active = thresholds.includes(value);
            return (
              <button
                key={value}
                type="button"
                onClick={() => toggleThreshold(value)}
                aria-pressed={active}
                className={`flex-1 cursor-pointer rounded-xl border py-2.5 text-sm font-semibold transition-colors ${
                  active
                    ? "border-accent bg-accent text-on-accent"
                    : "border-line bg-surface text-ink-muted hover:border-accent hover:text-accent"
                }`}
              >
                {value}%
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex gap-2 pt-1">
        <button type="submit" disabled={!valid} className={primaryButtonClass}>
          {initial ? "Save budget" : "Set budget"}
        </button>
        {onRemove && (
          <DeleteButton label="Remove" onDelete={onRemove} className="shrink-0" />
        )}
      </div>
    </form>
  );
}
