"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useData } from "@/components/DataProvider";
import AppFooter from "@/components/AppFooter";
import AppHeader from "@/components/AppHeader";
import EntryCard, { entryTitle } from "@/components/EntryCard";
import BottomSheet from "@/components/BottomSheet";
import DeleteButton from "@/components/DeleteButton";
import Stars from "@/components/Stars";
import Thumb from "@/components/Thumb";
import Icon from "@/components/Icon";
import type { JournalEntry } from "@/lib/data/types";
import {
  filterEntries,
  getBean,
  remainingGrams,
  sortEntriesDesc,
} from "@/lib/data/selectors";
import {
  formatDateLong,
  formatMoney,
  formatMonthYear,
  formatSeconds,
} from "@/lib/format";

type Filter = "all" | JournalEntry["type"];

const FILTERS: { id: Filter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "beans", label: "Beans" },
  { id: "cafe", label: "Cafe" },
  { id: "brew", label: "Brew" },
  { id: "gear", label: "Gear" },
];

const FEATURE_LINK: Record<JournalEntry["type"], { href: string; label: string }> = {
  beans: { href: "/beans", label: "Beans" },
  cafe: { href: "/cafe", label: "Cafe Hop" },
  brew: { href: "/brew", label: "Brew" },
  gear: { href: "/gear", label: "Gear" },
};

export default function JournalPage() {
  const { entries, deleteEntry, settings } = useData();
  const [filter, setFilter] = useState<Filter>("all");
  const [detail, setDetail] = useState<JournalEntry | null>(null);

  const filtered = useMemo(
    () => sortEntriesDesc(filterEntries(entries, filter)),
    [entries, filter]
  );

  const groups = useMemo(() => {
    const map = new Map<string, JournalEntry[]>();
    for (const entry of filtered) {
      const key = formatMonthYear(new Date(entry.createdAt));
      const list = map.get(key) ?? [];
      list.push(entry);
      map.set(key, list);
    }
    return [...map.entries()];
  }, [filtered]);

  const countFor = (f: Filter) => filterEntries(entries, f).length;

  return (
    <main className="mx-auto max-w-md space-y-5 px-4 py-6 pb-12">
      <AppHeader title="Journal" subtitle="Your whole coffee story" />

      {/* Filter chips */}
      <div className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
        {FILTERS.map((item) => {
          const active = filter === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setFilter(item.id)}
              aria-pressed={active}
              className={`shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                active
                  ? "border-accent bg-accent text-on-accent"
                  : "border-line bg-surface text-ink-muted hover:border-accent hover:text-accent"
              }`}
            >
              {item.label}
              <span className={`ml-1.5 tabular-nums ${active ? "opacity-80" : "text-ink-subtle"}`}>
                {countFor(item.id)}
              </span>
            </button>
          );
        })}
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-line px-5 py-12 text-center">
          <Icon name="journal" size={32} className="mx-auto text-accent" />
          <p className="mt-3 text-sm font-semibold text-ink">
            {filter === "all" ? "Your journal is empty." : `No ${filter} entries yet.`}
          </p>
          <p className="mt-1 text-xs text-ink-subtle">
            {filter === "all"
              ? "Log a bean, a cafe visit, or a brew to start the story."
              : "Try another filter, or add an entry from its feature."}
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {groups.map(([month, monthEntries]) => (
            <section key={month} className="space-y-2">
              <h2 className="px-1 text-[10px] font-semibold uppercase tracking-wider text-ink-subtle">
                {month}
              </h2>
              <div className="space-y-2">
                {monthEntries.map((entry) => (
                  <EntryCard
                    key={entry.id}
                    entry={entry}
                    onOpen={() => setDetail(entry)}
                  />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}

      <BottomSheet
        open={detail !== null}
        onClose={() => setDetail(null)}
        title={detail ? entryTitle(detail) : ""}
        subtitle={detail ? formatDateLong(detail.createdAt) : undefined}
      >
        {detail && (
          <div className="space-y-4">
            <div className="flex gap-3">
              <Thumb
                src={detail.imageThumb}
                alt=""
                className="h-20 w-20 shrink-0 rounded-2xl border border-line"
              />
              <div className="min-w-0 flex-1 space-y-1">
                {detail.rating ? <Stars value={detail.rating} /> : null}
                {typeof detail.cost === "number" && (
                  <p className="text-lg font-semibold text-ink tabular-nums">
                    {formatMoney(detail.cost, settings.currency)}
                  </p>
                )}
                {detail.type === "brew" && detail.flavorTags.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {detail.flavorTags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded-full border border-line-soft bg-accent-soft px-2 py-0.5 text-[11px] text-accent"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="space-y-2 rounded-2xl border border-line bg-accent-soft/40 p-3.5 text-sm">
              {detail.type === "beans" && (
                <>
                  <Row label="Origin" value={detail.origin || "—"} />
                  <Row label="Source" value={detail.source || "—"} />
                  <Row label="Bought" value={`${detail.grams}g`} />
                  <Row
                    label="Remaining"
                    value={`${remainingGrams(entries, detail.id)}g`}
                  />
                </>
              )}
              {detail.type === "cafe" && (
                <>
                  <Row label="Menu" value={detail.menu} />
                  <Row label="Location" value={detail.location} />
                </>
              )}
              {detail.type === "brew" && (
                <>
                  <Row label="Method" value={detail.method} />
                  <Row
                    label="Bean"
                    value={getBean(entries, detail.beanId)?.name ?? "No specific bean"}
                  />
                  {detail.recipeName && (
                    <Row label="Recipe" value={detail.recipeName} />
                  )}
                  <Row label="Dose" value={`${detail.doseGrams}g`} />
                  {typeof detail.yieldMl === "number" && (
                    <Row label="Yield" value={`${detail.yieldMl}ml`} />
                  )}
                  {typeof detail.waterMl === "number" && (
                    <Row label="Water" value={`${detail.waterMl}ml`} />
                  )}
                  {detail.ratio && <Row label="Ratio" value={`1:${detail.ratio}`} />}
                  {detail.timeSeconds && (
                    <Row label="Time" value={formatSeconds(detail.timeSeconds)} />
                  )}
                  {detail.grindSize && (
                    <Row label="Grind" value={detail.grindSize} />
                  )}
                  {detail.pressureBar && (
                    <Row label="Pressure" value={`${detail.pressureBar} bar`} />
                  )}
                  {detail.acidity != null && (
                    <Row label="Acidity" value={`${detail.acidity}/5`} />
                  )}
                  {detail.sweetness != null && (
                    <Row label="Sweetness" value={`${detail.sweetness}/5`} />
                  )}
                  {detail.body != null && (
                    <Row label="Body" value={`${detail.body}/5`} />
                  )}
                </>
              )}
              {detail.type === "gear" && (
                <Row label="Category" value={detail.category || "—"} />
              )}
            </div>

            {detail.notes && (
              <div>
                <p className="mb-1 text-xs font-medium uppercase tracking-wider text-ink-subtle">
                  Notes
                </p>
                <p className="text-sm leading-relaxed text-ink-muted">
                  {detail.notes}
                </p>
              </div>
            )}

            <div className="flex gap-2">
              <Link
                href={`${FEATURE_LINK[detail.type].href}?edit=${detail.id}`}
                className="flex-1 rounded-xl border border-accent/30 px-4 py-3 text-center text-sm font-semibold text-accent transition-colors hover:bg-accent hover:text-on-accent"
              >
                Edit in {FEATURE_LINK[detail.type].label}
              </Link>
              <DeleteButton
                label="Delete"
                onDelete={() => {
                  deleteEntry(detail.id);
                  setDetail(null);
                }}
              />
            </div>
          </div>
        )}
      </BottomSheet>

      <AppFooter />
    </main>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-xs text-ink-subtle">{label}</span>
      <span className="text-right text-sm font-medium text-ink">{value}</span>
    </div>
  );
}
