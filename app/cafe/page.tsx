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
import type { CafeEntry } from "@/lib/data/types";
import { sortEntriesDesc, totalSpend } from "@/lib/data/selectors";
import {
  dateInputFromIso,
  formatDate,
  formatMoney,
  isoFromDateInput,
  todayDateInput,
} from "@/lib/format";

export default function CafePage() {
  const { entries, settings, addEntry, updateEntry, deleteEntry } = useData();
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editing, setEditing] = useState<CafeEntry | null>(null);

  const visits = useMemo(
    () =>
      sortEntriesDesc(entries).filter(
        (e): e is CafeEntry => e.type === "cafe"
      ),
    [entries]
  );

  const cities = new Set(visits.map((v) => v.location)).size;
  const spent = totalSpend(visits);

  // Deep link from the Journal detail sheet: /cafe?edit=<id>
  useEffect(() => {
    const editId = new URLSearchParams(window.location.search).get("edit");
    if (!editId) return;
    const target = visits.find((visit) => visit.id === editId);
    if (target) {
      setEditing(target);
      setSheetOpen(true);
    }
    window.history.replaceState(null, "", window.location.pathname);
  }, [visits]);

  const openAdd = () => {
    setEditing(null);
    setSheetOpen(true);
  };
  const openEdit = (visit: CafeEntry) => {
    setEditing(visit);
    setSheetOpen(true);
  };
  const handleSave = (entry: CafeEntry) => {
    if (editing) updateEntry(entry);
    else addEntry(entry);
    setSheetOpen(false);
    setEditing(null);
  };

  return (
    <main className="mx-auto max-w-md space-y-5 px-4 py-6 pb-12">
      <AppHeader
        title="Cafe Hop"
        subtitle="Your cafe tasting journey"
        action={
          <button
            type="button"
            onClick={openAdd}
            className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-xl bg-accent px-3 py-2 text-xs font-semibold text-on-accent transition-colors hover:bg-accent-strong"
          >
            <Icon name="plus" size={14} />
            Log visit
          </button>
        }
      />

      {visits.length > 0 && (
        <div className="grid grid-cols-3 gap-2 text-center">
          <Stat label="Visits" value={String(visits.length)} />
          <Stat label="Cities" value={String(cities)} />
          <Stat label="Spent" value={formatMoney(spent, settings.currency)} />
        </div>
      )}

      {visits.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-line px-5 py-12 text-center">
          <Icon name="cafe" size={32} className="mx-auto text-accent" />
          <p className="mt-3 text-sm font-semibold text-ink">No cafe visits yet.</p>
          <p className="mt-1 text-xs text-ink-subtle">
            Log what you ordered, where, and how it tasted.
          </p>
          <button
            type="button"
            onClick={openAdd}
            className="mt-4 cursor-pointer rounded-xl bg-accent px-4 py-2.5 text-sm font-semibold text-on-accent transition-colors hover:bg-accent-strong"
          >
            Log your first visit
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {visits.map((visit) => (
            <button
              key={visit.id}
              type="button"
              onClick={() => openEdit(visit)}
              className="w-full cursor-pointer space-y-2 rounded-2xl border border-line bg-surface p-3.5 text-left transition-colors hover:border-accent/40"
            >
              <div className="flex items-center gap-3">
                <Thumb
                  src={visit.imageThumb}
                  alt=""
                  icon="cafe"
                  className="h-12 w-12 shrink-0 rounded-xl"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-ink">
                    {visit.cafeName}
                  </p>
                  <p className="truncate text-xs text-ink-subtle">
                    {visit.menu}
                  </p>
                  <p className="mt-0.5 flex items-center gap-1 text-[11px] text-ink-subtle">
                    <Icon name="pin" size={11} />
                    {visit.location}
                  </p>
                </div>
                <div className="flex shrink-0 flex-col items-end gap-1">
                  {typeof visit.cost === "number" && (
                    <span className="text-xs font-semibold tabular-nums text-ink">
                      {formatMoney(visit.cost, settings.currency)}
                    </span>
                  )}
                  {visit.rating ? <Stars value={visit.rating} size={12} /> : null}
                  <span className="text-[11px] text-ink-subtle">
                    {formatDate(visit.createdAt)}
                  </span>
                </div>
              </div>
              {visit.notes && (
                <p className="text-xs leading-relaxed text-ink-muted">
                  {visit.notes}
                </p>
              )}
            </button>
          ))}
        </div>
      )}

      <BottomSheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title={editing ? "Edit visit" : "Log a cafe visit"}
        subtitle="What you ordered, where, and how it was."
      >
        <CafeForm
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

function CafeForm({
  initial,
  currency,
  onSave,
  onDelete,
}: {
  initial: CafeEntry | null;
  currency: string;
  onSave: (entry: CafeEntry) => void;
  onDelete?: () => void;
}) {
  const [cafeName, setCafeName] = useState(initial?.cafeName ?? "");
  const [menu, setMenu] = useState(initial?.menu ?? "");
  const [location, setLocation] = useState(initial?.location ?? "");
  const [cost, setCost] = useState(initial?.cost ?? 0);
  const [rating, setRating] = useState(initial?.rating ?? 0);
  const [notes, setNotes] = useState(initial?.notes ?? "");
  const [imageThumb, setImageThumb] = useState<string | undefined>(
    initial?.imageThumb
  );
  const [date, setDate] = useState(
    initial ? dateInputFromIso(initial.createdAt) : todayDateInput()
  );

  const valid =
    cafeName.trim().length > 0 &&
    menu.trim().length > 0 &&
    location.trim().length > 0;

  const submit = () => {
    if (!valid) return;
    onSave({
      id: initial?.id ?? crypto.randomUUID(),
      type: "cafe",
      createdAt: isoFromDateInput(date),
      cafeName: cafeName.trim(),
      menu: menu.trim(),
      location: location.trim(),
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
        <label className={labelClass}>Cafe name</label>
        <input
          type="text"
          value={cafeName}
          onChange={(e) => setCafeName(e.target.value)}
          placeholder="e.g. Anomali Coffee"
          className={inputClass}
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className={labelClass}>What you ordered</label>
          <input
            type="text"
            value={menu}
            onChange={(e) => setMenu(e.target.value)}
            placeholder="V60 Gayo"
            className={inputClass}
          />
        </div>
        <div>
          <label className={labelClass}>City / area</label>
          <input
            type="text"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="Jakarta"
            className={inputClass}
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className={labelClass}>Price ({currency})</label>
          <NumericInput
            value={cost}
            onChange={setCost}
            min={0}
            ariaLabel="Price"
            className={inputClass}
          />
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
      </div>

      <div>
        <label className={labelClass}>Rating</label>
        <Stars value={rating} onChange={setRating} size={20} />
      </div>

      <div>
        <label className={labelClass}>Review</label>
        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={3}
          placeholder="How was the cup? Atmosphere, service…"
          className={textareaClass}
        />
      </div>

      <ImagePicker value={imageThumb} onChange={setImageThumb} />

      <div className="flex gap-2 pt-1">
        <button type="submit" disabled={!valid} className={primaryButtonClass}>
          {initial ? "Save changes" : "Log visit"}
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
