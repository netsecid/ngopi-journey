"use client";

import { useEffect, useMemo, useState } from "react";
import { useData } from "@/components/DataProvider";
import AppFooter from "@/components/AppFooter";
import AppHeader from "@/components/AppHeader";
import BottomSheet from "@/components/BottomSheet";
import DeleteButton from "@/components/DeleteButton";
import ImagePicker from "@/components/ImagePicker";
import NumericInput from "@/components/NumericInput";
import Stars from "@/components/Stars";
import Thumb from "@/components/Thumb";
import Icon from "@/components/Icon";
import {
  inputClass,
  labelClass,
  primaryButtonClass,
  textareaClass,
} from "@/components/formStyles";
import type { BeanEntry } from "@/lib/data/types";
import {
  remainingGrams,
  sortEntriesDesc,
  totalSpend,
} from "@/lib/data/selectors";
import {
  dateInputFromIso,
  formatDate,
  formatMoney,
  isoFromDateInput,
  todayDateInput,
} from "@/lib/format";

export default function BeansPage() {
  const { entries, settings, addEntry, updateEntry, deleteEntry } = useData();
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editing, setEditing] = useState<BeanEntry | null>(null);

  const beans = useMemo(
    () =>
      sortEntriesDesc(entries).filter(
        (e): e is BeanEntry => e.type === "beans"
      ),
    [entries]
  );

  const totalGrams = beans.reduce((sum, b) => sum + b.grams, 0);
  const spent = totalSpend(beans);

  // Deep link from the Journal detail sheet: /beans?edit=<id>
  useEffect(() => {
    const editId = new URLSearchParams(window.location.search).get("edit");
    if (!editId) return;
    const target = beans.find((bean) => bean.id === editId);
    if (target) {
      setEditing(target);
      setSheetOpen(true);
    }
    window.history.replaceState(null, "", window.location.pathname);
  }, [beans]);

  const openAdd = () => {
    setEditing(null);
    setSheetOpen(true);
  };
  const openEdit = (bean: BeanEntry) => {
    setEditing(bean);
    setSheetOpen(true);
  };

  const handleSave = (entry: BeanEntry) => {
    if (editing) updateEntry(entry);
    else addEntry(entry);
    setSheetOpen(false);
    setEditing(null);
  };

  return (
    <main className="mx-auto max-w-md space-y-5 px-4 py-6 pb-12">
      <AppHeader
        title="Beans"
        subtitle="What you've bought"
        action={
          <button
            type="button"
            onClick={openAdd}
            className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-xl bg-accent px-3 py-2 text-xs font-semibold text-on-accent transition-colors hover:bg-accent-strong"
          >
            <Icon name="plus" size={14} />
            Add
          </button>
        }
      />

      {beans.length > 0 && (
        <div className="grid grid-cols-3 gap-2 text-center">
          <Stat label="Lots" value={String(beans.length)} />
          <Stat label="Total" value={`${totalGrams.toLocaleString("en-US")}g`} />
          <Stat label="Spent" value={formatMoney(spent, settings.currency)} />
        </div>
      )}

      {beans.length === 0 ? (
        <EmptyState onAdd={openAdd} />
      ) : (
        <div className="space-y-3">
          {beans.map((bean) => {
            const remaining = remainingGrams(entries, bean.id);
            const pct = bean.grams > 0 ? Math.min(100, (remaining / bean.grams) * 100) : 0;
            return (
              <button
                key={bean.id}
                type="button"
                onClick={() => openEdit(bean)}
                className="w-full cursor-pointer space-y-2.5 rounded-2xl border border-line bg-surface p-3.5 text-left transition-colors hover:border-accent/40"
              >
                <div className="flex items-center gap-3">
                  <Thumb
                    src={bean.imageThumb}
                    alt=""
                    icon="beans"
                    className="h-12 w-12 shrink-0 rounded-xl"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-ink">
                      {bean.name}
                    </p>
                    <p className="truncate text-xs text-ink-subtle">
                      {[bean.origin, bean.source].filter(Boolean).join(" · ") ||
                        "—"}
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1">
                    {typeof bean.cost === "number" && (
                      <span className="text-xs font-semibold tabular-nums text-ink">
                        {formatMoney(bean.cost, settings.currency)}
                      </span>
                    )}
                    {bean.rating ? <Stars value={bean.rating} size={12} /> : null}
                  </div>
                </div>
                <div>
                  <div className="mb-1 flex justify-between text-[11px] text-ink-subtle">
                    <span>
                      {remaining}g left of {bean.grams}g
                    </span>
                    <span>{formatDate(bean.createdAt)}</span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-line-soft">
                    <div
                      className="h-full rounded-full bg-accent"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
                {bean.notes && (
                  <p className="text-xs text-ink-muted">{bean.notes}</p>
                )}
              </button>
            );
          })}
        </div>
      )}

      <BottomSheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title={editing ? "Edit bean" : "Add bean"}
        subtitle="A lot you bought — grams, price, and where from."
      >
        <BeanForm
          key={editing?.id ?? "new"}
          initial={editing}
          currency={settings.currency}
          onSave={handleSave}
          onDelete={
            editing
              ? () => {
                  deleteEntry(editing.id);
                  setSheetOpen(false);
                  setEditing(null);
                }
              : undefined
          }
        />
      </BottomSheet>

      <AppFooter />
    </main>
  );
}

function BeanForm({
  initial,
  currency,
  onSave,
  onDelete,
}: {
  initial: BeanEntry | null;
  currency: string;
  onSave: (entry: BeanEntry) => void;
  onDelete?: () => void;
}) {
  const [name, setName] = useState(initial?.name ?? "");
  const [origin, setOrigin] = useState(initial?.origin ?? "");
  const [source, setSource] = useState(initial?.source ?? "");
  const [grams, setGrams] = useState(initial?.grams ?? 250);
  const [cost, setCost] = useState(initial?.cost ?? 0);
  const [rating, setRating] = useState(initial?.rating ?? 0);
  const [notes, setNotes] = useState(initial?.notes ?? "");
  const [imageThumb, setImageThumb] = useState<string | undefined>(
    initial?.imageThumb
  );
  const [date, setDate] = useState(
    initial ? dateInputFromIso(initial.createdAt) : todayDateInput()
  );

  const valid = name.trim().length > 0 && grams > 0;

  const submit = () => {
    if (!valid) return;
    onSave({
      id: initial?.id ?? crypto.randomUUID(),
      type: "beans",
      createdAt: isoFromDateInput(date),
      name: name.trim(),
      origin: origin.trim() || undefined,
      source: source.trim() || undefined,
      grams,
      cost: cost > 0 ? cost : undefined,
      rating: rating || undefined,
      notes: notes.trim() || undefined,
      imageThumb,
    });
  };

  return (
    <form
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      <div>
        <label className={labelClass}>Bean name</label>
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g. Gayo Wine Natural"
          className={inputClass}
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className={labelClass}>Origin</label>
          <input
            type="text"
            value={origin}
            onChange={(e) => setOrigin(e.target.value)}
            placeholder="Aceh, Sumatra"
            className={inputClass}
          />
        </div>
        <div>
          <label className={labelClass}>Bought from</label>
          <input
            type="text"
            value={source}
            onChange={(e) => setSource(e.target.value)}
            placeholder="Roastery / shop"
            className={inputClass}
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className={labelClass}>Grams</label>
          <div className="relative">
            <NumericInput
              value={grams}
              onChange={setGrams}
              min={1}
              ariaLabel="Grams"
              className={`${inputClass} pr-10`}
            />
            <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-sm text-ink-muted">
              g
            </span>
          </div>
        </div>
        <div>
          <label className={labelClass}>Cost ({currency})</label>
          <NumericInput
            value={cost}
            onChange={setCost}
            min={0}
            ariaLabel="Cost"
            className={inputClass}
          />
        </div>
      </div>

      <div>
        <label className={labelClass}>Date</label>
        <input
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className={inputClass}
        />
      </div>

      <div>
        <label className={labelClass}>Rating</label>
        <Stars value={rating} onChange={setRating} size={20} />
      </div>

      <div>
        <label className={labelClass}>Notes</label>
        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={2}
          placeholder="Tasting notes, what you liked…"
          className={textareaClass}
        />
      </div>

      <ImagePicker value={imageThumb} onChange={setImageThumb} />

      <div className="flex gap-2 pt-1">
        <button type="submit" disabled={!valid} className={primaryButtonClass}>
          {initial ? "Save changes" : "Add bean"}
        </button>
        {onDelete && <DeleteButton onDelete={onDelete} className="shrink-0" />}
      </div>
    </form>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-line bg-surface px-2 py-2.5">
      <p className="text-[10px] uppercase tracking-wider text-ink-subtle">
        {label}
      </p>
      <p className="mt-0.5 truncate text-sm font-semibold tabular-nums text-ink">
        {value}
      </p>
    </div>
  );
}

function EmptyState({ onAdd }: { onAdd: () => void }) {
  return (
    <div className="rounded-3xl border border-dashed border-line px-5 py-12 text-center">
      <Icon name="beans" size={32} className="mx-auto text-accent" />
      <p className="mt-3 text-sm font-semibold text-ink">No beans yet.</p>
      <p className="mt-1 text-xs text-ink-subtle">
        Track what you buy, how much it costs, and how much is left.
      </p>
      <button
        type="button"
        onClick={onAdd}
        className="mt-4 cursor-pointer rounded-xl bg-accent px-4 py-2.5 text-sm font-semibold text-on-accent transition-colors hover:bg-accent-strong"
      >
        Add your first bean
      </button>
    </div>
  );
}
