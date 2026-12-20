"use client";

import { useEffect, useMemo, useState } from "react";
import { useData } from "@/components/DataProvider";
import AppFooter from "@/components/AppFooter";
import AppHeader from "@/components/AppHeader";
import BottomSheet from "@/components/BottomSheet";
import DeleteButton from "@/components/DeleteButton";
import EntryCard from "@/components/EntryCard";
import NumericInput from "@/components/NumericInput";
import Stars from "@/components/Stars";
import Icon from "@/components/Icon";
import {
  chipClass,
  inputClass,
  labelClass,
  primaryButtonClass,
  selectClass,
  textareaClass,
} from "@/components/formStyles";
import {
  BREW_METHODS,
  FLAVOR_GROUPS,
  type BeanEntry,
  type BrewEntry,
  type BrewMethod,
} from "@/lib/data/types";
import type { GrindSize } from "@/lib/types";
import {
  remainingGrams,
  sortEntriesDesc,
} from "@/lib/data/selectors";
import { BUILTIN_RECIPES } from "@/lib/builtinRecipes";
import type { SavedRecipe } from "@/lib/types";
import {
  dateInputFromIso,
  formatSeconds,
  isoFromDateInput,
  todayDateInput,
} from "@/lib/format";

const GRIND_SIZES: GrindSize[] = [
  "Extra-Fine",
  "Fine",
  "Medium-Fine",
  "Medium",
  "Medium-Coarse",
  "Coarse",
];

export default function BrewPage() {
  const {
    entries,
    recipes: userRecipes,
    addEntry,
    updateEntry,
    deleteEntry,
  } = useData();
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editing, setEditing] = useState<BrewEntry | null>(null);

  const brews = useMemo(
    () =>
      sortEntriesDesc(entries).filter(
        (e): e is BrewEntry => e.type === "brew"
      ),
    [entries]
  );
  const beans = useMemo(
    () =>
      sortEntriesDesc(entries).filter(
        (e): e is BeanEntry => e.type === "beans"
      ),
    [entries]
  );
  const recipes = useMemo(
    () => [...BUILTIN_RECIPES, ...userRecipes],
    [userRecipes]
  );

  const avgRating = useMemo(() => {
    const rated = brews.filter((b) => typeof b.rating === "number" && b.rating > 0);
    if (rated.length === 0) return null;
    return rated.reduce((sum, b) => sum + (b.rating ?? 0), 0) / rated.length;
  }, [brews]);

  const methods = new Set(brews.map((b) => b.method)).size;

  // Deep link from the Journal detail sheet: /brew?edit=<id>
  useEffect(() => {
    const editId = new URLSearchParams(window.location.search).get("edit");
    if (!editId) return;
    const target = brews.find((brew) => brew.id === editId);
    if (target) {
      setEditing(target);
      setSheetOpen(true);
    }
    window.history.replaceState(null, "", window.location.pathname);
  }, [brews]);

  const openAdd = () => {
    setEditing(null);
    setSheetOpen(true);
  };
  const openEdit = (brew: BrewEntry) => {
    setEditing(brew);
    setSheetOpen(true);
  };
  const handleSave = (entry: BrewEntry) => {
    if (editing) updateEntry(entry);
    else addEntry(entry);
    setSheetOpen(false);
    setEditing(null);
  };

  return (
    <main className="mx-auto max-w-md space-y-5 px-4 py-6 pb-12">
      <AppHeader
        title="Brew"
        subtitle="Your brewing history"
        action={
          <button
            type="button"
            onClick={openAdd}
            className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-xl bg-accent px-3 py-2 text-xs font-semibold text-on-accent transition-colors hover:bg-accent-strong"
          >
            <Icon name="plus" size={14} />
            Log brew
          </button>
        }
      />

      {brews.length > 0 && (
        <div className="grid grid-cols-3 gap-2 text-center">
          <Stat label="Brews" value={String(brews.length)} />
          <Stat label="Methods" value={String(methods)} />
          <Stat
            label="Avg rating"
            value={avgRating !== null ? avgRating.toFixed(1) : "—"}
          />
        </div>
      )}

      {brews.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-line px-5 py-12 text-center">
          <Icon name="brew" size={32} className="mx-auto text-accent" />
          <p className="mt-3 text-sm font-semibold text-ink">No brews logged yet.</p>
          <p className="mt-1 text-xs text-ink-subtle">
            Pick a bean, a recipe, and record how it tasted.
          </p>
          <button
            type="button"
            onClick={openAdd}
            className="mt-4 cursor-pointer rounded-xl bg-accent px-4 py-2.5 text-sm font-semibold text-on-accent transition-colors hover:bg-accent-strong"
          >
            Log your first brew
          </button>
        </div>
      ) : (
        <div className="space-y-2">
          {brews.map((brew) => (
            <EntryCard
              key={brew.id}
              entry={brew}
              onOpen={() => openEdit(brew)}
            />
          ))}
        </div>
      )}

      <BottomSheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title={editing ? "Edit brew" : "Log a brew"}
        subtitle="Method, bean, recipe, and how it tasted."
      >
        <BrewSessionForm
          key={editing?.id ?? "new"}
          initial={editing}
          beans={beans}
          recipes={recipes}
          entries={entries}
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

function BrewSessionForm({
  initial,
  beans,
  recipes,
  entries,
  onSave,
  onDelete,
}: {
  initial: BrewEntry | null;
  beans: BeanEntry[];
  recipes: SavedRecipe[];
  entries: Parameters<typeof remainingGrams>[0];
  onSave: (entry: BrewEntry) => void;
  onDelete?: () => void;
}) {
  const [method, setMethod] = useState<BrewMethod>(initial?.method ?? "Pour-over");
  const [beanId, setBeanId] = useState(initial?.beanId ?? "");
  const [recipeId, setRecipeId] = useState(initial?.recipeId ?? "");
  const [recipeName, setRecipeName] = useState(initial?.recipeName ?? "");
  const [doseGrams, setDoseGrams] = useState(initial?.doseGrams ?? 15);
  const [waterMl, setWaterMl] = useState(initial?.waterMl ?? 225);
  const [yieldMl, setYieldMl] = useState(initial?.yieldMl ?? 36);
  const [timeSeconds, setTimeSeconds] = useState(initial?.timeSeconds ?? 0);
  const [grindSize, setGrindSize] = useState<string>(initial?.grindSize ?? "Medium");
  const [pressureBar, setPressureBar] = useState(initial?.pressureBar ?? 9);
  const [flavorTags, setFlavorTags] = useState<string[]>(initial?.flavorTags ?? []);
  const [intensity, setIntensity] = useState(initial?.intensity ?? 0);
  const [rating, setRating] = useState(initial?.rating ?? 0);
  const [notes, setNotes] = useState(initial?.notes ?? "");
  const [date, setDate] = useState(
    initial ? dateInputFromIso(initial.createdAt) : todayDateInput()
  );

  const isEspresso = method === "Espresso";
  const valid = doseGrams > 0;

  const remainingAfter = (() => {
    if (!beanId) return null;
    const current = remainingGrams(entries, beanId);
    const alreadyCounted = initial?.type === "brew" && initial.beanId === beanId;
    const after = alreadyCounted ? current : current - doseGrams;
    return Math.max(0, after);
  })();

  const toggleFlavor = (tag: string) => {
    setFlavorTags((current) =>
      current.includes(tag) ? current.filter((t) => t !== tag) : [...current, tag]
    );
  };

  const submit = () => {
    if (!valid) return;
    const ratio = isEspresso
      ? doseGrams > 0 && yieldMl > 0
        ? Number((yieldMl / doseGrams).toFixed(1))
        : undefined
      : doseGrams > 0 && waterMl > 0
        ? Math.round(waterMl / doseGrams)
        : undefined;

    const entry: BrewEntry = {
      id: initial?.id ?? crypto.randomUUID(),
      type: "brew",
      createdAt: isoFromDateInput(date),
      method,
      beanId: beanId || undefined,
      recipeId: recipeId || undefined,
      recipeName: recipeName.trim() || undefined,
      doseGrams,
      ...(isEspresso ? { yieldMl } : { waterMl }),
      ratio,
      timeSeconds: timeSeconds > 0 ? timeSeconds : undefined,
      grindSize,
      ...(isEspresso ? { pressureBar } : {}),
      flavorTags,
      intensity: intensity > 0 ? intensity : undefined,
      rating: rating > 0 ? rating : undefined,
      notes: notes.trim() || undefined,
    };
    onSave(entry);
  };

  return (
    <form
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      {/* Method */}
      <div>
        <label className={labelClass}>Method</label>
        <div className="grid grid-cols-3 gap-2">
          {BREW_METHODS.map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMethod(m)}
              aria-pressed={method === m}
              className={`cursor-pointer rounded-xl border px-2 py-2.5 text-xs font-semibold transition-colors ${
                method === m
                  ? "border-accent bg-accent text-on-accent"
                  : "border-line bg-surface text-ink-muted hover:border-accent hover:text-accent"
              }`}
            >
              {m}
            </button>
          ))}
        </div>
      </div>

      {/* Bean */}
      <div>
        <label className={labelClass}>Bean</label>
        <select
          value={beanId}
          onChange={(e) => setBeanId(e.target.value)}
          className={selectClass}
        >
          <option value="">No specific bean</option>
          {beans.map((bean) => (
            <option key={bean.id} value={bean.id}>
              {bean.name} — {remainingGrams(entries, bean.id)}g left
            </option>
          ))}
        </select>
        {remainingAfter !== null && (
          <p className="mt-1.5 text-[11px] text-ink-subtle">
            Remaining after this brew: ~{remainingAfter}g
          </p>
        )}
      </div>

      {/* Recipe */}
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className={labelClass}>Recipe</label>
          <select
            value={recipeId}
            onChange={(e) => {
              const id = e.target.value;
              setRecipeId(id);
              const found = recipes.find((r) => r.id === id);
              if (found) setRecipeName(found.name);
            }}
            className={selectClass}
          >
            <option value="">None</option>
            {recipes.map((recipe) => (
              <option key={recipe.id} value={recipe.id}>
                {recipe.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className={labelClass}>Drink name</label>
          <input
            type="text"
            value={recipeName}
            onChange={(e) => setRecipeName(e.target.value)}
            placeholder="e.g. House Espresso"
            className={inputClass}
          />
        </div>
      </div>

      {/* Dose + water/yield */}
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className={labelClass}>Dose</label>
          <div className="relative">
            <NumericInput
              value={doseGrams}
              onChange={setDoseGrams}
              min={1}
              ariaLabel="Dose grams"
              className={`${inputClass} pr-10`}
            />
            <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-sm text-ink-muted">
              g
            </span>
          </div>
        </div>
        {isEspresso ? (
          <div>
            <label className={labelClass}>Yield out</label>
            <div className="relative">
              <NumericInput
                value={yieldMl}
                onChange={setYieldMl}
                min={0}
                ariaLabel="Yield ml"
                className={`${inputClass} pr-10`}
              />
              <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-sm text-ink-muted">
                ml
              </span>
            </div>
          </div>
        ) : (
          <div>
            <label className={labelClass}>Water</label>
            <div className="relative">
              <NumericInput
                value={waterMl}
                onChange={setWaterMl}
                min={0}
                ariaLabel="Water ml"
                className={`${inputClass} pr-10`}
              />
              <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-sm text-ink-muted">
                ml
              </span>
            </div>
          </div>
        )}
      </div>

      {doseGrams > 0 && (
        <p className="-mt-1 text-[11px] text-ink-subtle">
          Ratio ≈{" "}
          <span className="font-medium text-ink-muted">
            1:
            {isEspresso
              ? yieldMl > 0
                ? (yieldMl / doseGrams).toFixed(1)
                : "—"
              : waterMl > 0
                ? Math.round(waterMl / doseGrams)
                : "—"}
          </span>
        </p>
      )}

      {/* Time + grind */}
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className={labelClass}>Time</label>
          <div className="relative">
            <NumericInput
              value={timeSeconds}
              onChange={setTimeSeconds}
              min={0}
              ariaLabel="Time seconds"
              className={`${inputClass} pr-10`}
            />
            <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-sm text-ink-muted">
              s
            </span>
          </div>
          {timeSeconds > 0 && (
            <p className="mt-1 text-[11px] text-ink-subtle">
              {formatSeconds(timeSeconds)}
            </p>
          )}
        </div>
        <div>
          <label className={labelClass}>Grind</label>
          <select
            value={grindSize}
            onChange={(e) => setGrindSize(e.target.value)}
            className={selectClass}
          >
            {GRIND_SIZES.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>
        </div>
      </div>

      {isEspresso && (
        <div>
          <label className={labelClass}>Pressure (bar)</label>
          <NumericInput
            value={pressureBar}
            onChange={setPressureBar}
            min={0}
            max={20}
            ariaLabel="Pressure bar"
            className={inputClass}
          />
        </div>
      )}

      {/* Date */}
      <div>
        <label className={labelClass}>Date</label>
        <input
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className={inputClass}
        />
      </div>

      {/* Flavor tags */}
      <div>
        <label className={labelClass}>Taste</label>
        <div className="space-y-2.5">
          {FLAVOR_GROUPS.map((group) => (
            <div key={group.name}>
              <p className="mb-1.5 text-[11px] text-ink-subtle">{group.name}</p>
              <div className="flex flex-wrap gap-1.5">
                {group.tags.map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => toggleFlavor(tag)}
                    aria-pressed={flavorTags.includes(tag)}
                    className={chipClass(flavorTags.includes(tag))}
                  >
                    {tag}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Intensity */}
      <div>
        <label className={labelClass}>Intensity</label>
        <div className="flex gap-2">
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => setIntensity(intensity === n ? 0 : n)}
              aria-pressed={intensity === n}
              className={`flex-1 cursor-pointer rounded-xl border py-2.5 text-sm font-semibold transition-colors ${
                intensity === n
                  ? "border-accent bg-accent text-on-accent"
                  : "border-line bg-surface text-ink-muted hover:border-accent hover:text-accent"
              }`}
            >
              {n}
            </button>
          ))}
        </div>
      </div>

      {/* Rating */}
      <div>
        <label className={labelClass}>Rating</label>
        <Stars value={rating} onChange={setRating} size={20} />
      </div>

      {/* Notes */}
      <div>
        <label className={labelClass}>Notes</label>
        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={2}
          placeholder="What worked? What would you change?"
          className={textareaClass}
        />
      </div>

      <div className="flex gap-2 pt-1">
        <button type="submit" disabled={!valid} className={primaryButtonClass}>
          {initial ? "Save changes" : "Log brew"}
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
