import type {
  BeanEntry,
  BrewEntry,
  BrewMethod,
  BudgetGoal,
  JournalEntry,
  PurchasableEntry,
} from "@/lib/data/types";
import { formatMonthYear, formatWeekRange } from "@/lib/format";

// ─── Basic helpers ───────────────────────────────────────────────────────────

export function entryDate(entry: JournalEntry): Date {
  return new Date(entry.createdAt);
}

/** Whole days elapsed since an ISO timestamp, or null if unknown. */
export function daysSince(
  iso: string | null | undefined,
  now: Date = new Date()
): number | null {
  if (!iso) return null;
  const t = new Date(iso).getTime();
  if (Number.isNaN(t)) return null;
  return Math.floor((now.getTime() - t) / 86_400_000);
}

export function hasCost(entry: JournalEntry): entry is PurchasableEntry {
  return (
    (entry.type === "beans" || entry.type === "cafe" || entry.type === "gear") &&
    typeof entry.cost === "number"
  );
}

export function sortEntriesDesc(entries: JournalEntry[]): JournalEntry[] {
  return [...entries].sort(
    (a, b) => entryDate(b).getTime() - entryDate(a).getTime()
  );
}

export function filterEntries(
  entries: JournalEntry[],
  type: "all" | JournalEntry["type"]
): JournalEntry[] {
  return type === "all" ? entries : entries.filter((e) => e.type === type);
}

export function inRange(iso: string, start: Date, end: Date): boolean {
  const t = new Date(iso).getTime();
  return t >= start.getTime() && t < end.getTime();
}

export function filterByRange(
  entries: JournalEntry[],
  start: Date,
  end: Date
): JournalEntry[] {
  return entries.filter((e) => inRange(e.createdAt, start, end));
}

// ─── Periods ─────────────────────────────────────────────────────────────────

export interface PeriodRange {
  start: Date;
  end: Date;
  label: string;
}

export function monthRange(anchor: Date): PeriodRange {
  const start = new Date(anchor.getFullYear(), anchor.getMonth(), 1);
  const end = new Date(anchor.getFullYear(), anchor.getMonth() + 1, 1);
  return { start, end, label: formatMonthYear(start) };
}

export function yearRange(anchor: Date): PeriodRange {
  const start = new Date(anchor.getFullYear(), 0, 1);
  const end = new Date(anchor.getFullYear() + 1, 0, 1);
  return { start, end, label: String(anchor.getFullYear()) };
}

/** Week starts Monday 00:00 local. */
export function weekRange(anchor: Date): PeriodRange {
  const day = anchor.getDay(); // 0 Sun … 6 Sat
  const diffToMonday = day === 0 ? 6 : day - 1;
  const start = new Date(
    anchor.getFullYear(),
    anchor.getMonth(),
    anchor.getDate() - diffToMonday
  );
  const end = new Date(
    start.getFullYear(),
    start.getMonth(),
    start.getDate() + 7
  );
  return { start, end, label: formatWeekRange(start, end) };
}

export function shiftMonth(anchor: Date, delta: number): Date {
  return new Date(anchor.getFullYear(), anchor.getMonth() + delta, 1);
}

export function shiftYear(anchor: Date, delta: number): Date {
  return new Date(anchor.getFullYear() + delta, 0, 1);
}

// ─── Spending / budget ───────────────────────────────────────────────────────

export function totalSpend(entries: JournalEntry[]): number {
  return entries.reduce((sum, e) => sum + (hasCost(e) ? e.cost ?? 0 : 0), 0);
}

export function spentInRange(
  entries: JournalEntry[],
  start: Date,
  end: Date
): number {
  return totalSpend(filterByRange(entries, start, end));
}

export interface BudgetStatus {
  limit: number;
  spent: number;
  remaining: number;
  /** Percentage of limit used (can exceed 100). */
  pct: number;
  /** Percent thresholds reached, e.g. 75. */
  crossed: number[];
  /** Highest threshold reached, or null if below the first threshold. */
  topCrossed: number | null;
  period: BudgetGoal["period"];
  periodLabel: string;
  range: PeriodRange;
}

export function budgetStatus(
  entries: JournalEntry[],
  goal: BudgetGoal,
  anchor: Date = new Date()
): BudgetStatus {
  const range = goal.period === "weekly" ? weekRange(anchor) : monthRange(anchor);
  const spent = spentInRange(entries, range.start, range.end);
  const limit = goal.amount;
  const pct = limit > 0 ? (spent / limit) * 100 : 0;
  const crossed = [...goal.thresholds]
    .sort((a, b) => a - b)
    .filter((threshold) => pct >= threshold);

  return {
    limit,
    spent,
    remaining: limit - spent,
    pct,
    crossed,
    topCrossed: crossed.length > 0 ? crossed[crossed.length - 1] : null,
    period: goal.period,
    periodLabel: range.label,
    range,
  };
}

export interface WrapBudgetTarget {
  target: number;
  label: string;
}

/**
 * Budget amount to compare against a Wrap range.
 * Monthly goals scale ×12 for yearly; weekly goals scale by the actual weeks
 * spanned (so a weekly budget still shows up in the monthly/yearly Wrap).
 */
export function budgetTargetForWrap(
  goal: BudgetGoal | null,
  mode: "monthly" | "yearly",
  range: { start: Date; end: Date }
): WrapBudgetTarget | null {
  if (!goal) return null;

  if (goal.period === "monthly") {
    return mode === "monthly"
      ? { target: goal.amount, label: "Monthly budget" }
      : { target: goal.amount * 12, label: "Annual budget (12× monthly)" };
  }

  if (mode === "yearly") {
    return {
      target: Math.round(goal.amount * 52),
      label: "Annual budget (from weekly goal)",
    };
  }

  const days = Math.max(
    1,
    (range.end.getTime() - range.start.getTime()) / 86_400_000
  );
  return {
    target: Math.round(goal.amount * (days / 7)),
    label: "Monthly budget (from weekly goal)",
  };
}

export interface SpendBreakdown {
  beans: number;
  cafe: number;
  gear: number;
  total: number;
}

export function spendBreakdown(entries: JournalEntry[]): SpendBreakdown {
  const breakdown: SpendBreakdown = { beans: 0, cafe: 0, gear: 0, total: 0 };
  for (const entry of entries) {
    if (!hasCost(entry)) continue;
    const cost = entry.cost ?? 0;
    breakdown[entry.type] += cost;
    breakdown.total += cost;
  }
  return breakdown;
}

// ─── Beans ───────────────────────────────────────────────────────────────────

export function getBean(
  entries: JournalEntry[],
  beanId: string | undefined
): BeanEntry | undefined {
  if (!beanId) return undefined;
  return entries.find(
    (e): e is BeanEntry => e.type === "beans" && e.id === beanId
  );
}

export function brewsForBean(
  entries: JournalEntry[],
  beanId: string
): BrewEntry[] {
  return entries.filter(
    (e): e is BrewEntry => e.type === "brew" && e.beanId === beanId
  );
}

/** Grams remaining in a bean lot = bought grams − doses of brews using it. */
export function remainingGrams(
  entries: JournalEntry[],
  beanId: string
): number {
  const bean = getBean(entries, beanId);
  if (!bean) return 0;
  const used = brewsForBean(entries, beanId).reduce(
    (sum, brew) => sum + brew.doseGrams,
    0
  );
  return Math.max(0, bean.grams - used);
}

export function gramsUsed(entries: JournalEntry[], beanId: string): number {
  return brewsForBean(entries, beanId).reduce(
    (sum, brew) => sum + brew.doseGrams,
    0
  );
}

// ─── Wrap stats ──────────────────────────────────────────────────────────────

export interface CountItem {
  name: string;
  count: number;
}

export interface WrapStats {
  from: Date;
  to: Date;
  entriesCount: number;
  totalSpent: number;
  breakdown: { beans: number; cafe: number; gear: number };
  beansBought: number;
  totalGrams: number;
  cafeVisits: number;
  cities: CountItem[];
  brews: number;
  brewsByMethod: CountItem[];
  avgRating: number | null;
  topFlavors: CountItem[];
  topBean: CountItem | null;
  topCafe: CountItem | null;
}

export function computeWrapStats(
  allEntries: JournalEntry[],
  from: Date,
  to: Date
): WrapStats {
  const entries = filterByRange(allEntries, from, to);
  const breakdown = spendBreakdown(entries);

  const beans = entries.filter(
    (e): e is BeanEntry => e.type === "beans"
  );
  const cafes = entries.filter((e) => e.type === "cafe");
  const gear = entries.filter((e) => e.type === "gear");
  const brews = entries.filter((e): e is BrewEntry => e.type === "brew");

  const count = (values: string[]): CountItem[] => {
    const map = new Map<string, number>();
    for (const value of values) {
      map.set(value, (map.get(value) ?? 0) + 1);
    }
    return [...map.entries()]
      .map(([name, n]) => ({ name, count: n }))
      .sort((a, b) => b.count - a.count);
  };

  const cities = count(
    cafes
      .map((c) => (c.type === "cafe" ? c.location : ""))
      .filter(Boolean)
  );

  const brewsByMethod = count(brews.map((b) => b.method)).sort((a, b) => {
    const order = (m: string) =>
      ["Pour-over", "Espresso", "Moka pot", "French press", "AeroPress", "Other"].indexOf(m);
    return order(a.name) - order(b.name);
  });

  const ratings = entries
    .map((e) => e.rating)
    .filter((r): r is number => typeof r === "number" && r > 0);
  const avgRating =
    ratings.length > 0
      ? ratings.reduce((a, b) => a + b, 0) / ratings.length
      : null;

  const flavorCounts = count(brews.flatMap((b) => b.flavorTags ?? []));
  const topFlavors = flavorCounts.slice(0, 5);

  // Top bean by number of brews, resolved to its name.
  const beanNames = new Map<string, string>();
  for (const e of allEntries) {
    if (e.type === "beans") beanNames.set(e.id, e.name);
  }
  const beanBrewCounts = count(
    brews.map((b) => b.beanId).filter((id): id is string => Boolean(id))
  );
  const topBeanCount = beanBrewCounts[0];
  const topBean: CountItem | null = topBeanCount
    ? {
        name: beanNames.get(topBeanCount.name) ?? "Unknown bean",
        count: topBeanCount.count,
      }
    : null;

  const cafeNames = count(
    cafes
      .map((c) => (c.type === "cafe" ? c.cafeName : ""))
      .filter(Boolean)
  );
  const topCafe: CountItem | null = cafeNames[0] ?? null;

  return {
    from,
    to,
    entriesCount: entries.length,
    totalSpent: breakdown.total,
    breakdown: {
      beans: breakdown.beans,
      cafe: breakdown.cafe,
      gear: breakdown.gear,
    },
    beansBought: beans.length,
    totalGrams: beans.reduce((sum, b) => sum + b.grams, 0),
    cafeVisits: cafes.length,
    cities,
    brews: brews.length,
    brewsByMethod,
    avgRating,
    topFlavors,
    topBean,
    topCafe,
  };
}

export function methodLabel(method: BrewMethod): string {
  return method;
}

// ─── Taste recommendation ───────────────────────────────────────────────────

export interface TasteRecommendation {
  title: string;
  detail: string;
}

/**
 * Rule-based recommendation from acidity / sweetness / body (each 1–5).
 * Missing axes are treated as neutral (3). Returns null when nothing is set.
 */
export function recommendTaste(scales: {
  acidity?: number;
  sweetness?: number;
  body?: number;
}): TasteRecommendation | null {
  const { acidity, sweetness, body } = scales;
  if (acidity == null && sweetness == null && body == null) return null;

  const a = acidity ?? 3;
  const s = sweetness ?? 3;
  const b = body ?? 3;

  const max = Math.max(a, s, b);
  const min = Math.min(a, s, b);

  if (max - min <= 1) {
    return {
      title: "Beautifully balanced",
      detail:
        "Acidity, sweetness, and body are in harmony. Enjoy it as-is — changes are a matter of taste.",
    };
  }
  if (a >= 4 && a - s >= 2) {
    return {
      title: "Bright & lively",
      detail:
        "High acidity with less sweetness. Try a slightly finer grind or a higher ratio to round out the brightness.",
    };
  }
  if (a <= 2 && b >= 4) {
    return {
      title: "Mellow & full",
      detail:
        "Low acidity with a heavy body. A coarser grind or lower brew temperature can add clarity.",
    };
  }
  if (s >= 4 && s - a >= 2) {
    return {
      title: "Sweet spot",
      detail:
        "Lovely sweetness. A touch coarser — or a cooler pour — could brighten the acidity.",
    };
  }
  if (b <= 2 && (a >= 4 || s >= 4)) {
    return {
      title: "Light & airy",
      detail:
        "Thin body with a lively cup. A longer ratio or a finer grind can add more texture.",
    };
  }
  if (b >= 4 && a >= 4) {
    return {
      title: "Big & vibrant",
      detail:
        "Intense and full-bodied. Lower the dose or coarsen slightly to soften the cup.",
    };
  }
  return {
    title: "Well-rounded",
    detail:
      "A pleasing cup overall. Try nudging one variable at a time to find your sweet spot.",
  };
}
