import type { BudgetStatus } from "@/lib/data/selectors";
import { formatMoney } from "@/lib/format";

/**
 * Browser notifications for budget thresholds.
 *
 * We remember the highest threshold already announced for each budget period
 * (in localStorage) so a notification fires once per threshold per period —
 * crossing 75% doesn't re-fire on every new entry. Only works while the app is
 * open; true push while closed would need a backend.
 */

const SEEN_KEY = "ngopi_budget_thresholds";

function periodKey(status: BudgetStatus): string {
  return `${status.period}:${status.range.start.toISOString()}`;
}

function readSeen(): Record<string, number> {
  if (typeof window === "undefined") return {};
  try {
    const raw = localStorage.getItem(SEEN_KEY);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    return parsed && typeof parsed === "object"
      ? (parsed as Record<string, number>)
      : {};
  } catch {
    return {};
  }
}

function writeSeen(seen: Record<string, number>): void {
  if (typeof window === "undefined") return;
  try {
    const entries = Object.entries(seen);
    const trimmed =
      entries.length > 24
        ? Object.fromEntries(entries.slice(entries.length - 24))
        : seen;
    localStorage.setItem(SEEN_KEY, JSON.stringify(trimmed));
  } catch {
    // Storage may be unavailable; notification dedupe is best-effort.
  }
}

/** Record the current threshold as already handled (no notification). */
export function markBudgetThresholdSeen(status: BudgetStatus): void {
  if (status.topCrossed === null) return;
  const seen = readSeen();
  const key = periodKey(status);
  if ((seen[key] ?? 0) < status.topCrossed) {
    seen[key] = status.topCrossed;
    writeSeen(seen);
  }
}

/**
 * Fire a browser notification if the status has crossed a threshold that
 * hasn't been announced yet for this period. Requires permission already
 * granted; callers gate on the user's `browserNotifications` setting.
 */
export function maybeNotifyBudgetThreshold(
  status: BudgetStatus,
  currency: string
): void {
  if (typeof window === "undefined" || typeof Notification === "undefined") {
    return;
  }
  if (Notification.permission !== "granted") return;
  if (status.topCrossed === null) return;

  const key = periodKey(status);
  const seen = readSeen();
  if ((seen[key] ?? 0) >= status.topCrossed) return;

  seen[key] = status.topCrossed;
  writeSeen(seen);

  const title =
    status.pct >= 100
      ? "You're over budget"
      : `You've used ${Math.round(status.pct)}% of your budget`;
  const body =
    status.pct >= 100
      ? `${formatMoney(status.spent, currency)} of ${formatMoney(status.limit, currency)} for ${status.periodLabel}.`
      : `${formatMoney(status.spent, currency)} spent — ${formatMoney(Math.max(0, status.remaining), currency)} left for ${status.periodLabel}.`;

  try {
    new Notification(title, { body, tag: `ngopi-budget-${key}` });
  } catch {
    // Some browsers only allow notifications from a service worker; ignore.
  }
}
