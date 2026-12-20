"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useData } from "@/components/DataProvider";
import AppFooter from "@/components/AppFooter";
import AppHeader from "@/components/AppHeader";
import WrapShareModal from "@/components/WrapShareModal";
import Icon from "@/components/Icon";
import {
  budgetTargetForWrap,
  computeWrapStats,
  monthRange,
  shiftMonth,
  shiftYear,
  yearRange,
} from "@/lib/data/selectors";
import { useNow } from "@/lib/useNow";
import { formatMoney } from "@/lib/format";
import { buildWrapCardData } from "@/lib/wrapCard";

type WrapMode = "monthly" | "yearly";

function budgetColor(pct: number): string {
  if (pct >= 100) return "var(--phase-7)";
  if (pct >= 75) return "var(--accent)";
  return "var(--success)";
}

export default function WrapPage() {
  const { entries, goal, settings } = useData();
  const now = useNow();
  const [mode, setMode] = useState<WrapMode>("monthly");
  const [anchor, setAnchor] = useState<Date | null>(null);
  const [shareOpen, setShareOpen] = useState(false);

  useEffect(() => {
    if (now && !anchor) setAnchor(now);
  }, [now, anchor]);

  const effectiveAnchor = anchor ?? now;

  const range = useMemo(() => {
    if (!effectiveAnchor) return null;
    return mode === "monthly"
      ? monthRange(effectiveAnchor)
      : yearRange(effectiveAnchor);
  }, [effectiveAnchor, mode]);

  const stats = useMemo(() => {
    if (!range) return null;
    return computeWrapStats(entries, range.start, range.end);
  }, [entries, range]);

  const canGoNext = useMemo(() => {
    if (!now || !effectiveAnchor || !range) return false;
    const nextAnchor =
      mode === "monthly"
        ? shiftMonth(effectiveAnchor, 1)
        : shiftYear(effectiveAnchor, 1);
    const nextRange = mode === "monthly" ? monthRange(nextAnchor) : yearRange(nextAnchor);
    return nextRange.start.getTime() <= now.getTime();
  }, [now, effectiveAnchor, mode, range]);

  const go = (delta: number) => {
    if (!effectiveAnchor) return;
    setAnchor(
      mode === "monthly"
        ? shiftMonth(effectiveAnchor, delta)
        : shiftYear(effectiveAnchor, delta)
    );
  };

  if (!range || !stats || !effectiveAnchor) {
    return (
      <main className="mx-auto max-w-md space-y-5 px-4 py-6 pb-12">
        <AppHeader title="Wrap" subtitle="Your coffee journey, wrapped" />
        <div className="h-48 animate-pulse rounded-3xl border border-line bg-surface" />
      </main>
    );
  }

  const currency = settings.currency;

  const budgetTargetInfo = budgetTargetForWrap(goal, mode, range);
  const budgetTarget = budgetTargetInfo?.target ?? null;
  const budgetLabel = budgetTargetInfo?.label ?? "";

  const budgetPct =
    budgetTarget !== null && budgetTarget > 0
      ? (stats.totalSpent / budgetTarget) * 100
      : null;

  const budgetLine =
    budgetPct !== null
      ? `${Math.round(budgetPct)}% of ${mode === "monthly" ? "monthly" : "annual"} budget`
      : null;

  const cardData = buildWrapCardData(
    stats,
    range.label,
    mode,
    currency,
    budgetLine
  );

  const maxMethodCount = Math.max(
    1,
    ...stats.brewsByMethod.map((m) => m.count)
  );

  return (
    <main className="mx-auto max-w-md space-y-5 px-4 py-6 pb-12">
      <AppHeader title="Wrap" subtitle="Your coffee journey, wrapped" />

      {/* Mode toggle */}
      <div className="flex overflow-hidden rounded-xl border border-line bg-surface">
        {(["monthly", "yearly"] as const).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => setMode(m)}
            aria-pressed={mode === m}
            className={`flex-1 cursor-pointer py-2.5 text-sm font-semibold transition-colors ${
              mode === m
                ? "bg-accent text-on-accent"
                : "text-ink-muted hover:bg-accent-soft"
            }`}
          >
            {m === "monthly" ? "Monthly" : "Yearly"}
          </button>
        ))}
      </div>

      {/* Period navigation */}
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => go(-1)}
          aria-label="Previous period"
          className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-line text-ink-muted transition-colors hover:bg-accent-soft hover:text-accent"
        >
          <Icon name="chevron-left" size={18} />
        </button>
        <h2 className="font-display text-lg font-semibold text-ink">
          {range.label}
        </h2>
        <button
          type="button"
          onClick={() => go(1)}
          disabled={!canGoNext}
          aria-label="Next period"
          className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-line text-ink-muted transition-colors hover:bg-accent-soft hover:text-accent disabled:cursor-not-allowed disabled:opacity-30"
        >
          <Icon name="chevron-right" size={18} />
        </button>
      </div>

      {stats.entriesCount === 0 ? (
        <div className="rounded-3xl border border-dashed border-line px-5 py-12 text-center">
          <Icon name="wrap" size={32} className="mx-auto text-accent" />
          <p className="mt-3 text-sm font-semibold text-ink">
            Nothing logged for {range.label} yet.
          </p>
          <p className="mt-1 text-xs text-ink-subtle">
            Log beans, cafe visits, and brews — your wrap builds itself.
          </p>
          <Link
            href="/"
            className="mt-4 inline-block rounded-xl bg-accent px-4 py-2.5 text-sm font-semibold text-on-accent transition-colors hover:bg-accent-strong"
          >
            Start logging →
          </Link>
        </div>
      ) : (
        <>
          {/* Hero */}
          <section className="space-y-4 rounded-3xl bg-ink p-5 text-on-ink">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wider opacity-70">
                Spent on coffee
              </p>
              <p className="mt-1 font-display text-3xl font-bold tabular-nums">
                {formatMoney(stats.totalSpent, currency)}
              </p>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <HeroStat value={stats.brews} label="Brews" />
              <HeroStat value={stats.cafeVisits} label="Cafes" />
              <HeroStat value={stats.beansBought} label="Beans" />
            </div>
          </section>

          {/* Brew methods */}
          {stats.brewsByMethod.length > 0 && (
            <Section title="Brew methods">
              <div className="space-y-2.5">
                {stats.brewsByMethod.map((method) => (
                  <div key={method.name} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-ink-muted">{method.name}</span>
                      <span className="font-semibold tabular-nums text-ink">
                        {method.count}
                      </span>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-line-soft">
                      <div
                        className="h-full rounded-full bg-accent"
                        style={{
                          width: `${(method.count / maxMethodCount) * 100}%`,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </Section>
          )}

          {/* Top flavors */}
          {stats.topFlavors.length > 0 && (
            <Section title="Top flavors">
              <div className="flex flex-wrap gap-1.5">
                {stats.topFlavors.map((flavor) => (
                  <span
                    key={flavor.name}
                    className="inline-flex items-center gap-1.5 rounded-full border border-line-soft bg-accent-soft px-3 py-1 text-xs font-medium text-accent"
                  >
                    {flavor.name}
                    <span className="tabular-nums opacity-70">
                      ×{flavor.count}
                    </span>
                  </span>
                ))}
              </div>
            </Section>
          )}

          {/* Cities */}
          {stats.cities.length > 0 && (
            <Section title="Places">
              <div className="space-y-1.5">
                {stats.cities.map((city) => (
                  <div
                    key={city.name}
                    className="flex items-center justify-between text-sm"
                  >
                    <span className="flex items-center gap-1.5 text-ink-muted">
                      <Icon name="pin" size={13} />
                      {city.name}
                    </span>
                    <span className="text-xs font-semibold tabular-nums text-ink">
                      {city.count} visit{city.count !== 1 ? "s" : ""}
                    </span>
                  </div>
                ))}
              </div>
            </Section>
          )}

          {/* Highlights */}
          <Section title="Highlights">
            <div className="space-y-2 text-sm">
              {stats.topBean && (
                <HighlightRow
                  label="Top bean"
                  value={`${stats.topBean.name} ×${stats.topBean.count}`}
                />
              )}
              {stats.topCafe && (
                <HighlightRow
                  label="Top cafe"
                  value={`${stats.topCafe.name} ×${stats.topCafe.count}`}
                />
              )}
              {stats.avgRating !== null && (
                <HighlightRow
                  label="Avg rating"
                  value={`${stats.avgRating.toFixed(1)} / 5`}
                />
              )}
              <HighlightRow
                label="Entries logged"
                value={String(stats.entriesCount)}
              />
            </div>
          </Section>

          {/* Spending breakdown */}
          <Section title="Spending breakdown">
            <div className="space-y-3">
              {(
                [
                  ["beans", "Beans"],
                  ["cafe", "Cafe Hop"],
                  ["gear", "Gear"],
                ] as const
              ).map(([key, label]) => {
                const amount = stats.breakdown[key];
                const share =
                  stats.totalSpent > 0
                    ? (amount / stats.totalSpent) * 100
                    : 0;
                return (
                  <div key={key} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-ink-muted">{label}</span>
                      <span className="font-medium tabular-nums text-ink">
                        {formatMoney(amount, currency)}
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
            </div>
          </Section>

          {/* Budget vs actual */}
          {budgetTarget !== null && budgetPct !== null && (
            <Section title={budgetLabel}>
              <div className="space-y-2">
                <div className="flex items-end justify-between">
                  <p className="font-display text-xl font-bold tabular-nums text-ink">
                    {formatMoney(stats.totalSpent, currency)}
                  </p>
                  <p className="text-xs text-ink-subtle">
                    of {formatMoney(budgetTarget, currency)} ·{" "}
                    {Math.round(budgetPct)}%
                  </p>
                </div>
                <div className="h-2.5 overflow-hidden rounded-full bg-line-soft">
                  <div
                    className="h-full rounded-full transition-[width] duration-300"
                    style={{
                      width: `${Math.min(100, budgetPct)}%`,
                      backgroundColor: budgetColor(budgetPct),
                    }}
                  />
                </div>
              </div>
            </Section>
          )}

          {/* Share */}
          <button
            type="button"
            onClick={() => setShareOpen(true)}
            className="w-full cursor-pointer rounded-2xl bg-accent py-4 text-base font-semibold tracking-wide text-on-accent transition-colors hover:bg-accent-strong"
          >
            Share your wrap →
          </button>
        </>
      )}

      {shareOpen && (
        <WrapShareModal data={cardData} onClose={() => setShareOpen(false)} />
      )}

      <AppFooter />
    </main>
  );
}

function HeroStat({ value, label }: { value: number; label: string }) {
  return (
    <div>
      <p className="font-display text-2xl font-bold tabular-nums">{value}</p>
      <p className="text-[10px] font-semibold uppercase tracking-wider opacity-70">
        {label}
      </p>
    </div>
  );
}

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="space-y-3 rounded-3xl border border-line bg-surface p-5">
      <h2 className="text-sm font-semibold text-ink">{title}</h2>
      {children}
    </section>
  );
}

function HighlightRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-xs text-ink-subtle">{label}</span>
      <span className="truncate text-right text-sm font-medium text-ink">
        {value}
      </span>
    </div>
  );
}
