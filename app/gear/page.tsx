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
  selectClass,
  textareaClass,
} from "@/components/formStyles";
import { GEAR_CATEGORIES, type GearEntry } from "@/lib/data/types";
import { sortEntriesDesc, totalSpend } from "@/lib/data/selectors";
import {
  dateInputFromIso,
  formatDate,
  formatMoney,
  isoFromDateInput,
  todayDateInput,
} from "@/lib/format";

export default function GearPage() {
  const { entries, settings, addEntry, updateEntry, deleteEntry } = useData();
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editing, setEditing] = useState<GearEntry | null>(null);

  const gear = useMemo(
    () =>
      sortEntriesDesc(entries).filter(
        (e): e is GearEntry => e.type === "gear"
      ),
    [entries]
  );

  const spent = totalSpend(gear);

  // Deep link from the Journal detail sheet: /gear?edit=<id>
  useEffect(() => {
    const editId = new URLSearchParams(window.location.search).get("edit");
    if (!editId) return;
    const target = gear.find((entry) => entry.id === editId);
    if (target) {
      setEditing(target);
      setSheetOpen(true);
    }
    window.history.replaceState(null, "", window.location.pathname);
  }, [gear]);

  const openAdd = () => {
    setEditing(null);
    setSheetOpen(true);
  };
  const openEdit = (item: GearEntry) => {
    setEditing(item);
    setSheetOpen(true);
  };
  const handleSave = (entry: GearEntry) => {
    if (editing) updateEntry(entry);
    else addEntry(entry);
    setSheetOpen(false);
    setEditing(null);
  };

  return (
    <main className="mx-auto max-w-md space-y-5 px-4 py-6 pb-12">
      <AppHeader
        title="Gear"
        subtitle="Tools, filters & accessories"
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

      {gear.length > 0 && (
        <div className="grid grid-cols-2 gap-2 text-center">
          <Stat label="Items" value={String(gear.length)} />
          <Stat label="Spent" value={formatMoney(spent, settings.currency)} />
        </div>
      )}

      {gear.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-line px-5 py-12 text-center">
          <Icon name="gear" size={32} className="mx-auto text-accent" />
          <p className="mt-3 text-sm font-semibold text-ink">No gear tracked yet.</p>
          <p className="mt-1 text-xs text-ink-subtle">
            Grinders, drippers, filters, accessories — anything coffee-related.
          </p>
          <button
            type="button"
            onClick={openAdd}
            className="mt-4 cursor-pointer rounded-xl bg-accent px-4 py-2.5 text-sm font-semibold text-on-accent transition-colors hover:bg-accent-strong"
          >
            Add an item
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {gear.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => openEdit(item)}
              className="flex w-full cursor-pointer items-center gap-3 rounded-2xl border border-line bg-surface p-3.5 text-left transition-colors hover:border-accent/40"
            >
              <Thumb
                src={item.imageThumb}
                alt=""
                icon="gear"
                className="h-12 w-12 shrink-0 rounded-xl"
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-ink">
                  {item.item}
                </p>
                <p className="truncate text-xs text-ink-subtle">
                  {[item.category, formatDate(item.createdAt)]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
                {item.notes && (
                  <p className="mt-0.5 truncate text-xs text-ink-muted">
                    {item.notes}
                  </p>
                )}
              </div>
              <div className="flex shrink-0 flex-col items-end gap-1">
                {typeof item.cost === "number" && (
                  <span className="text-xs font-semibold tabular-nums text-ink">
                    {formatMoney(item.cost, settings.currency)}
                  </span>
                )}
                {item.rating ? <Stars value={item.rating} size={12} /> : null}
              </div>
            </button>
          ))}
        </div>
      )}

      <BottomSheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title={editing ? "Edit gear" : "Add gear"}
        subtitle="A coffee tool or accessory you bought."
      >
        <GearForm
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

function GearForm({
  initial,
  currency,
  onSave,
  onDelete,
}: {
  initial: GearEntry | null;
  currency: string;
  onSave: (entry: GearEntry) => void;
  onDelete?: () => void;
}) {
  const [item, setItem] = useState(initial?.item ?? "");
  const [category, setCategory] = useState(
    initial?.category ?? GEAR_CATEGORIES[0]
  );
  const [cost, setCost] = useState(initial?.cost ?? 0);
  const [rating, setRating] = useState(initial?.rating ?? 0);
  const [notes, setNotes] = useState(initial?.notes ?? "");
  const [imageThumb, setImageThumb] = useState<string | undefined>(
    initial?.imageThumb
  );
  const [date, setDate] = useState(
    initial ? dateInputFromIso(initial.createdAt) : todayDateInput()
  );

  const valid = item.trim().length > 0;

  const submit = () => {
    if (!valid) return;
    onSave({
      id: initial?.id ?? crypto.randomUUID(),
      type: "gear",
      createdAt: isoFromDateInput(date),
      item: item.trim(),
      category,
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
        <label className={labelClass}>Item</label>
        <input
          type="text"
          value={item}
          onChange={(e) => setItem(e.target.value)}
          placeholder="e.g. Hario V60 Dripper 02"
          className={inputClass}
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className={labelClass}>Category</label>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className={selectClass}
          >
            {GEAR_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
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

      <div className="grid grid-cols-2 gap-3">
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
      </div>

      <div>
        <label className={labelClass}>Notes</label>
        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={2}
          placeholder="Why you bought it, how it's holding up…"
          className={textareaClass}
        />
      </div>

      <ImagePicker value={imageThumb} onChange={setImageThumb} />

      <div className="flex gap-2 pt-1">
        <button type="submit" disabled={!valid} className={primaryButtonClass}>
          {initial ? "Save changes" : "Add item"}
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
