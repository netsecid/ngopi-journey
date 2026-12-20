"use client";

import type { BrewEntry, JournalEntry } from "@/lib/data/types";
import { useData } from "@/components/DataProvider";
import { getBean } from "@/lib/data/selectors";
import { formatDate, formatMoney } from "@/lib/format";
import Thumb from "@/components/Thumb";
import Stars from "@/components/Stars";
import type { IconName } from "@/components/Icon";

const TYPE_META: Record<
  JournalEntry["type"],
  { label: string; icon: IconName }
> = {
  beans: { label: "Beans", icon: "beans" },
  cafe: { label: "Cafe", icon: "cafe" },
  brew: { label: "Brew", icon: "brew" },
  gear: { label: "Gear", icon: "gear" },
};

export function brewSubtitle(brew: BrewEntry, beanName?: string): string {
  const parts: string[] = [brew.method];
  if (brew.doseGrams) {
    parts.push(
      brew.yieldMl
        ? `${brew.doseGrams}g → ${brew.yieldMl}ml`
        : `${brew.doseGrams}g${brew.waterMl ? ` · ${brew.waterMl}ml` : ""}`
    );
  }
  if (beanName) parts.push(beanName);
  return parts.join(" · ");
}

export function entryTitle(entry: JournalEntry): string {
  switch (entry.type) {
    case "beans":
      return entry.name;
    case "cafe":
      return entry.cafeName;
    case "brew":
      return entry.recipeName || `${entry.method} brew`;
    case "gear":
      return entry.item;
  }
}

export default function EntryCard({
  entry,
  onOpen,
}: {
  entry: JournalEntry;
  onOpen?: () => void;
}) {
  const { entries, settings } = useData();
  const meta = TYPE_META[entry.type];

  let subtitle = "";
  if (entry.type === "beans") {
    subtitle = [
      entry.origin,
      `${entry.grams}g`,
      entry.source,
    ]
      .filter(Boolean)
      .join(" · ");
  } else if (entry.type === "cafe") {
    subtitle = `${entry.menu} · ${entry.location}`;
  } else if (entry.type === "brew") {
    subtitle = brewSubtitle(entry, getBean(entries, entry.beanId)?.name);
  } else {
    subtitle = entry.category ?? "Gear";
  }

  return (
    <button
      type="button"
      onClick={onOpen}
      disabled={!onOpen}
      className={`flex w-full items-center gap-3 rounded-2xl border border-line bg-surface p-3 text-left transition-colors ${
        onOpen ? "cursor-pointer hover:border-accent/40 hover:bg-accent-soft/40" : ""
      }`}
    >
      <Thumb
        src={entry.imageThumb}
        alt=""
        icon={meta.icon}
        className="h-12 w-12 shrink-0 rounded-xl"
      />
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-accent">
            {meta.label}
          </span>
          <span className="ml-auto text-[11px] text-ink-subtle">
            {formatDate(entry.createdAt)}
          </span>
        </div>
        <p className="truncate text-sm font-semibold text-ink">
          {entryTitle(entry)}
        </p>
        <p className="truncate text-xs text-ink-subtle">{subtitle}</p>
        {entry.notes && (
          <p className="mt-0.5 truncate text-xs text-ink-muted">{entry.notes}</p>
        )}
      </div>
      <div className="flex shrink-0 flex-col items-end gap-1">
        {typeof entry.cost === "number" && (
          <span className="text-xs font-semibold tabular-nums text-ink">
            {formatMoney(entry.cost, settings.currency)}
          </span>
        )}
        {entry.rating ? <Stars value={entry.rating} size={12} /> : null}
      </div>
    </button>
  );
}
