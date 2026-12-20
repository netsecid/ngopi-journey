"use client";

import { useEffect, useMemo, useState } from "react";
import { useData } from "@/components/DataProvider";
import AppFooter from "@/components/AppFooter";
import AppHeader from "@/components/AppHeader";
import BottomSheet from "@/components/BottomSheet";
import BrewTimer from "@/components/BrewTimer";
import DeleteButton from "@/components/DeleteButton";
import EntryCard from "@/components/EntryCard";
import NumericInput from "@/components/NumericInput";
import Stars from "@/components/Stars";
import Stopwatch from "@/components/Stopwatch";
import Icon from "@/components/Icon";
import {
  chipClass,
  inputClass,
  labelClass,
  primaryButtonClass,
  secondaryButtonClass,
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
import type { BrewStep, GrindSize, SavedRecipe } from "@/lib/types";
import {
  planFromRecipe,
  planStandardV60,
} from "@/lib/calculations";
import {
  recommendTaste,
  remainingGrams,
  sortEntriesDesc,
} from "@/lib/data/selectors";
import { BUILTIN_RECIPES } from "@/lib/builtinRecipes";
import { consumePendingLoad } from "@/lib/recipes";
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

type View = "list" | "setup" | "timer" | "done";

type PendingBrew = {
  method: BrewMethod;
  beanId?: string;
  recipeId?: string;
  recipeName?: string;
  doseGrams: number;
  waterMl?: number;
  yieldMl?: number;
  ratio?: number;
  grindSize?: string;
  pressureBar?: number;
  steps?: BrewStep[];
  totalSeconds?: number;
};

function buildBase(pending: PendingBrew, elapsed: number): BrewEntry {
  return {
    id: crypto.randomUUID(),
    type: "brew",
    createdAt: new Date().toISOString(),
    method: pending.method,
    beanId: pending.beanId,
    recipeId: pending.recipeId,
    recipeName: pending.recipeName,
    doseGrams: pending.doseGrams,
    ...(pending.method === "Espresso"
      ? { yieldMl: pending.yieldMl }
      : { waterMl: pending.waterMl }),
    ratio: pending.ratio,
    timeSeconds: elapsed > 0 ? elapsed : undefined,
    grindSize: pending.grindSize,
    ...(pending.method === "Espresso" ? { pressureBar: pending.pressureBar } : {}),
    flavorTags: [],
  };
}

export default function BrewPage() {
  const {
    entries,
    recipes: userRecipes,
    settings,
    addEntry,
    updateEntry,
    deleteEntry,
  } = useData();

  const [view, setView] = useState<View>("list");
  const [pendingRecipe, setPendingRecipe] = useState<SavedRecipe | null>(null);
  const [pending, setPending] = useState<PendingBrew | null>(null);
  const [elapsed, setElapsed] = useState(0);

  const [sheetOpen, setSheetOpen] = useState(false);
  const [editing, setEditing] = useState<BrewEntry | null>(null);
  const [tasteOpen, setTasteOpen] = useState(false);
  const [tasting, setTasting] = useState<BrewEntry | null>(null);
  const [tasteMode, setTasteMode] = useState<"create" | "update">("update");

  const hiddenBuiltins = settings.hiddenBuiltinRecipeIds ?? [];
  const builtins = BUILTIN_RECIPES.filter((r) => !hiddenBuiltins.includes(r.id));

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

  const avgRating = useMemo(() => {
    const rated = brews.filter(
      (b) => typeof b.rating === "number" && b.rating > 0
    );
    if (rated.length === 0) return null;
    return rated.reduce((sum, b) => sum + (b.rating ?? 0), 0) / rated.length;
  }, [brews]);

  const methods = new Set(brews.map((b) => b.method)).size;

  // Recipe handoff from Recipes / "Start a brew with this recipe".
  useEffect(() => {
    const recipe = consumePendingLoad();
    if (recipe) {
      setPendingRecipe(recipe);
      setView("setup");
    }
  }, []);

  // Deep link from the Journal detail sheet: /brew?edit=<id>
  useEffect(() => {
    const editId = new URLSearchParams(window.location.search).get("edit");
    if (!editId) return;
    const target = brews.find((brew) => brew.id === editId);
    if (target) {
      setEditing(target);
      setSheetOpen(true);
      setView("list");
    }
    window.history.replaceState(null, "", window.location.pathname);
  }, [brews]);

  const startBrewNow = () => {
    setPendingRecipe(null);
    setView("setup");
  };

  const openAdd = () => {
    setEditing(null);
    setSheetOpen(true);
  };
  const openEdit = (brew: BrewEntry) => {
    setEditing(brew);
    setSheetOpen(true);
  };

  // "Log past brew" step 1 → then taste.
  const handleSave = (entry: BrewEntry) => {
    if (editing) updateEntry(entry);
    else addEntry(entry);
    setSheetOpen(false);
    setEditing(null);
    setTasting(entry);
    setTasteMode("update");
    setTasteOpen(true);
  };

  const handleSaveTaste = (entry: BrewEntry) => {
    if (tasteMode === "create") {
      addEntry(entry);
      resetBrew();
    } else {
      updateEntry(entry);
      closeTaste();
    }
  };

  const handleSkipTaste = () => {
    if (tasteMode === "create") {
      if (tasting) addEntry(tasting);
      resetBrew();
    } else {
      closeTaste();
    }
  };

  const closeTaste = () => {
    setTasteOpen(false);
    setTasting(null);
  };

  // Brew-now flow: timer finished → done.
  const handleTimerFinish = (seconds: number) => {
    setElapsed(seconds);
    setView("done");
  };

  const rateIt = () => {
    if (!pending) return;
    setTasting(buildBase(pending, elapsed));
    setTasteMode("create");
    setTasteOpen(true);
  };

  const logWithoutTasting = () => {
    if (!pending) return;
    addEntry(buildBase(pending, elapsed));
    resetBrew();
  };

  const resetBrew = () => {
    setView("list");
    setPending(null);
    setPendingRecipe(null);
    setElapsed(0);
    closeTaste();
  };

  return (
    <main className="mx-auto max-w-md space-y-5 px-4 py-6 pb-12">
      {view === "list" && (
        <>
          <AppHeader title="Brew" subtitle="Your brewing history" />

          {/* Start / log */}
          <section className="space-y-2 rounded-3xl border border-line bg-surface p-4">
            <p className="text-xs text-ink-subtle">
              Brew with the timer &amp; taste it right after — or log a past cup.
            </p>
            <button
              type="button"
              onClick={startBrewNow}
              className="w-full cursor-pointer rounded-2xl bg-accent py-3.5 text-base font-semibold text-on-accent transition-colors hover:bg-accent-strong"
            >
              Start a brew →
            </button>
            <button
              type="button"
              onClick={openAdd}
              className="w-full cursor-pointer rounded-2xl border border-line py-3 text-sm font-semibold text-ink-muted transition-colors hover:bg-accent-soft hover:text-accent"
            >
              Log past brew
            </button>
          </section>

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
            <div className="rounded-3xl border border-dashed border-line px-5 py-10 text-center">
              <Icon name="brew" size={32} className="mx-auto text-accent" />
              <p className="mt-3 text-sm font-semibold text-ink">
                No brews yet.
              </p>
              <p className="mt-1 text-xs text-ink-subtle">
                Start a brew to run the timer, then rate how it tasted.
              </p>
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
        </>
      )}

      {view === "setup" && (
        <BrewSetupView
          key={pendingRecipe?.id ?? "fresh"}
          beans={beans}
          entries={entries}
          builtins={builtins}
          savedRecipes={userRecipes}
          initialRecipeId={pendingRecipe?.id}
          initialWeight={pendingRecipe?.coffeeWeight}
          onCancel={resetBrew}
          onStart={(next) => {
            setPending(next);
            setElapsed(0);
            setView("timer");
          }}
        />
      )}

      {view === "timer" && pending && (
        <TimerView
          pending={pending}
          onCancel={resetBrew}
          onFinish={handleTimerFinish}
        />
      )}

      {view === "done" && pending && (
        <DoneView
          pending={pending}
          elapsed={elapsed}
          onRate={rateIt}
          onLog={logWithoutTasting}
          onBack={resetBrew}
        />
      )}

      {/* Log past brew — details */}
      <BottomSheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title={editing ? "Edit brew" : "Log a brew"}
        subtitle="Method, bean, recipe, and amounts."
      >
        <BrewSessionForm
          key={editing?.id ?? "new"}
          initial={editing}
          beans={beans}
          recipes={[...builtins, ...userRecipes]}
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

      {/* Taste review (shared by both flows) */}
      <BottomSheet
        open={tasteOpen}
        onClose={handleSkipTaste}
        title="How did it taste?"
        subtitle="Rate acidity, sweetness & body for a suggestion."
      >
        {tasting && (
          <TasteForm
            key={tasting.id}
            brew={tasting}
            onSave={handleSaveTaste}
            onSkip={handleSkipTaste}
          />
        )}
      </BottomSheet>

      {view === "list" && <AppFooter />}
    </main>
  );
}

function BrewSetupView({
  beans,
  entries,
  builtins,
  savedRecipes,
  initialRecipeId,
  initialWeight,
  onCancel,
  onStart,
}: {
  beans: BeanEntry[];
  entries: Parameters<typeof remainingGrams>[0];
  builtins: SavedRecipe[];
  savedRecipes: SavedRecipe[];
  initialRecipeId?: string;
  initialWeight?: number;
  onCancel: () => void;
  onStart: (pending: PendingBrew) => void;
}) {
  const [method, setMethod] = useState<BrewMethod>("Pour-over");
  const [beanId, setBeanId] = useState("");
  const [recipeId, setRecipeId] = useState<string>(initialRecipeId ?? "standard");
  const [dose, setDose] = useState(initialWeight ?? 15);
  const [yieldMl, setYieldMl] = useState(36);
  const [waterMl, setWaterMl] = useState(240);
  const [grindSize, setGrindSize] = useState<string>("Medium");
  const [pressureBar, setPressureBar] = useState(9);

  const isPour = method === "Pour-over";
  const isEspresso = method === "Espresso";

  const selectedRecipe =
    recipeId !== "standard"
      ? [...builtins, ...savedRecipes].find((r) => r.id === recipeId)
      : null;

  const plan =
    isPour && dose > 0
      ? recipeId === "standard"
        ? planStandardV60(dose)
        : selectedRecipe
          ? planFromRecipe(selectedRecipe, dose)
          : null
      : null;

  const remainingAfter = beanId
    ? Math.max(0, remainingGrams(entries, beanId) - dose)
    : null;

  const start = () => {
    if (isPour) {
      if (!plan) return;
      onStart({
        method,
        beanId: beanId || undefined,
        recipeId: selectedRecipe?.id,
        recipeName:
          recipeId === "standard" ? "Standard V60" : selectedRecipe?.name,
        doseGrams: plan.coffeeWeight,
        waterMl: plan.totalWater,
        ratio: plan.ratio,
        grindSize: plan.grindSize,
        steps: plan.steps,
        totalSeconds: plan.totalSeconds,
      });
    } else if (isEspresso) {
      onStart({
        method,
        beanId: beanId || undefined,
        doseGrams: dose,
        yieldMl,
        ratio:
          dose > 0 && yieldMl > 0
            ? Number((yieldMl / dose).toFixed(1))
            : undefined,
        grindSize,
        pressureBar,
      });
    } else {
      onStart({
        method,
        beanId: beanId || undefined,
        doseGrams: dose,
        waterMl,
        grindSize,
      });
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-xl font-bold text-ink">Brew setup</h1>
          <p className="text-xs text-ink-subtle">Pick your method and recipe.</p>
        </div>
        <button
          type="button"
          onClick={onCancel}
          className="cursor-pointer rounded-xl border border-line px-3 py-2 text-xs font-medium text-ink-muted transition-colors hover:bg-accent-soft hover:text-accent"
        >
          Cancel
        </button>
      </div>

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

      {/* Note for non-pour-over methods */}
      {!isPour && (
        <div className="rounded-2xl border border-line bg-accent-soft p-3.5 text-xs leading-relaxed text-ink-muted">
          <p className="font-semibold text-ink">{method} is log-only for now</p>
          <p className="mt-0.5">
            No guided recipe or step timer yet — just time it with the stopwatch
            and rate it after.
          </p>
        </div>
      )}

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

      {isPour && (
        <>
          {/* Recipe */}
          <div>
            <label className={labelClass}>Recipe</label>
            <select
              value={recipeId}
              onChange={(e) => setRecipeId(e.target.value)}
              className={selectClass}
            >
              <option value="standard">Standard V60 (1:15)</option>
              {builtins.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
              {savedRecipes.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
          </div>

          {/* Coffee weight */}
          <div>
            <label className={labelClass}>Coffee weight</label>
            <div className="relative">
              <NumericInput
                value={dose}
                onChange={setDose}
                min={1}
                ariaLabel="Coffee weight"
                className={`${inputClass} pr-10`}
              />
              <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-sm text-ink-muted">
                g
              </span>
            </div>
          </div>

          {/* Plan preview */}
          {plan && (
            <div className="space-y-2.5 rounded-2xl border border-line bg-surface p-4">
              <div className="flex flex-wrap gap-1.5">
                <Chip>{plan.grindSize}</Chip>
                <Chip>1:{plan.ratio}</Chip>
                <Chip>{plan.temperature}°C</Chip>
                <Chip>{plan.totalWater}ml</Chip>
                <Chip>{plan.steps.length} steps</Chip>
              </div>
              <div className="space-y-1 border-t border-line-soft pt-2 text-sm">
                {plan.steps.map((step, i) => (
                  <div key={`${step.name}-${i}`} className="flex items-center justify-between">
                    <span className="truncate text-ink-muted">{step.name}</span>
                    <span className="flex-shrink-0 font-medium tabular-nums text-ink">
                      {step.waterAmount}ml{" "}
                      <span className="text-xs font-normal text-ink-subtle">
                        {step.startSeconds}–{step.endSeconds}s
                      </span>
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}

      {isEspresso && (
        <>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Dose" unit="g" value={dose} onChange={setDose} />
            <Field label="Yield out" unit="ml" value={yieldMl} onChange={setYieldMl} />
          </div>
          <div className="grid grid-cols-2 gap-3">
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
            <Field
              label="Pressure (bar)"
              unit=""
              value={pressureBar}
              onChange={setPressureBar}
            />
          </div>
        </>
      )}

      {!isPour && !isEspresso && (
        <div className="grid grid-cols-2 gap-3">
          <Field label="Dose" unit="g" value={dose} onChange={setDose} />
          <Field label="Water" unit="ml" value={waterMl} onChange={setWaterMl} />
        </div>
      )}

      <button
        type="button"
        onClick={start}
        disabled={isPour && !plan}
        className="w-full cursor-pointer rounded-2xl bg-accent py-4 text-base font-semibold text-on-accent transition-colors hover:bg-accent-strong disabled:opacity-40"
      >
        {isPour ? "Start brewing →" : isEspresso ? "Start shot →" : "Start →"}
      </button>
    </div>
  );
}

function Field({
  label,
  unit,
  value,
  onChange,
}: {
  label: string;
  unit: string;
  value: number;
  onChange: (v: number) => void;
}) {
  return (
    <div>
      <label className={labelClass}>{label}</label>
      <div className="relative">
        <NumericInput
          value={value}
          onChange={onChange}
          min={0}
          ariaLabel={label}
          className={`${inputClass} pr-10`}
        />
        {unit && (
          <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-sm text-ink-muted">
            {unit}
          </span>
        )}
      </div>
    </div>
  );
}

function Chip({ children }: { children: React.ReactNode }) {
  return (
    <span className="rounded-full border border-line-soft bg-accent-soft px-2.5 py-0.5 text-xs text-accent">
      {children}
    </span>
  );
}

function TimerView({
  pending,
  onCancel,
  onFinish,
}: {
  pending: PendingBrew;
  onCancel: () => void;
  onFinish: (seconds: number) => void;
}) {
  const isStepTimer =
    pending.method === "Pour-over" && pending.steps && pending.steps.length > 0;

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-xl font-bold text-ink">Brewing…</h1>
          <p className="text-xs text-ink-subtle">
            {pending.recipeName ?? pending.method} · {pending.doseGrams}g
          </p>
        </div>
        <button
          type="button"
          onClick={onCancel}
          className="cursor-pointer rounded-xl border border-line px-3 py-2 text-xs font-medium text-ink-muted transition-colors hover:bg-accent-soft hover:text-accent"
        >
          Cancel
        </button>
      </div>

      {isStepTimer ? (
        <BrewTimer
          steps={pending.steps!}
          totalSeconds={pending.totalSeconds ?? 150}
          onComplete={() => onFinish(pending.totalSeconds ?? 150)}
        />
      ) : (
        <Stopwatch
          onFinish={onFinish}
          targetSeconds={pending.method === "Espresso" ? 28 : undefined}
        />
      )}
    </div>
  );
}

function DoneView({
  pending,
  elapsed,
  onRate,
  onLog,
  onBack,
}: {
  pending: PendingBrew;
  elapsed: number;
  onRate: () => void;
  onLog: () => void;
  onBack: () => void;
}) {
  return (
    <div className="space-y-5 text-center">
      <div className="rounded-3xl border border-line bg-surface p-8">
        <p className="text-4xl">🎉</p>
        <h1 className="mt-3 font-display text-xl font-bold text-ink">
          Brew complete
        </h1>
        <p className="mt-1 text-sm text-ink-muted">
          {pending.recipeName ?? pending.method} · {pending.doseGrams}g
          {elapsed > 0 ? ` · ${formatSeconds(elapsed)}` : ""}
        </p>
      </div>

      <button
        type="button"
        onClick={onRate}
        className="w-full cursor-pointer rounded-2xl bg-accent py-4 text-base font-semibold text-on-accent transition-colors hover:bg-accent-strong"
      >
        How did it taste? →
      </button>
      <button
        type="button"
        onClick={onLog}
        className="w-full cursor-pointer rounded-2xl border border-line py-3 text-sm font-semibold text-ink-muted transition-colors hover:bg-accent-soft hover:text-accent"
      >
        Save without tasting
      </button>
      <button
        type="button"
        onClick={onBack}
        className="cursor-pointer text-xs text-ink-subtle underline-offset-2 hover:text-ink hover:underline"
      >
        Discard
      </button>
    </div>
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
  const [method, setMethod] = useState<BrewMethod>(
    initial?.method ?? "Pour-over"
  );
  const [beanId, setBeanId] = useState(initial?.beanId ?? "");
  const [recipeId, setRecipeId] = useState(initial?.recipeId ?? "");
  const [recipeName, setRecipeName] = useState(initial?.recipeName ?? "");
  const [doseGrams, setDoseGrams] = useState(initial?.doseGrams ?? 15);
  const [waterMl, setWaterMl] = useState(initial?.waterMl ?? 225);
  const [yieldMl, setYieldMl] = useState(initial?.yieldMl ?? 36);
  const [timeSeconds, setTimeSeconds] = useState(initial?.timeSeconds ?? 0);
  const [grindSize, setGrindSize] = useState<string>(
    initial?.grindSize ?? "Medium"
  );
  const [pressureBar, setPressureBar] = useState(initial?.pressureBar ?? 9);
  const [date, setDate] = useState(
    initial ? dateInputFromIso(initial.createdAt) : todayDateInput()
  );

  const isEspresso = method === "Espresso";
  const valid = doseGrams > 0;

  const remainingAfter = (() => {
    if (!beanId) return null;
    const current = remainingGrams(entries, beanId);
    const alreadyCounted =
      initial?.type === "brew" && initial.beanId === beanId;
    const after = alreadyCounted ? current : current - doseGrams;
    return Math.max(0, after);
  })();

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
      flavorTags: initial?.flavorTags ?? [],
      acidity: initial?.acidity,
      sweetness: initial?.sweetness,
      body: initial?.body,
      rating: initial?.rating,
      notes: initial?.notes,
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

      <div>
        <label className={labelClass}>Date</label>
        <input
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className={inputClass}
        />
      </div>

      <div className="flex gap-2 pt-1">
        <button type="submit" disabled={!valid} className={primaryButtonClass}>
          {initial ? "Save changes" : "Continue to taste →"}
        </button>
        {onDelete && <DeleteButton onDelete={onDelete} className="shrink-0" />}
      </div>
    </form>
  );
}

const TASTE_AXES: {
  key: "acidity" | "sweetness" | "body";
  label: string;
  hint: string;
}[] = [
  { key: "acidity", label: "Acidity", hint: "brightness" },
  { key: "sweetness", label: "Sweetness", hint: "sugar & honey" },
  { key: "body", label: "Body", hint: "mouthfeel" },
];

function TasteForm({
  brew,
  onSave,
  onSkip,
}: {
  brew: BrewEntry;
  onSave: (entry: BrewEntry) => void;
  onSkip: () => void;
}) {
  const [acidity, setAcidity] = useState(brew.acidity ?? 0);
  const [sweetness, setSweetness] = useState(brew.sweetness ?? 0);
  const [body, setBody] = useState(brew.body ?? 0);
  const [flavorTags, setFlavorTags] = useState<string[]>(brew.flavorTags ?? []);
  const [rating, setRating] = useState(brew.rating ?? 0);
  const [notes, setNotes] = useState(brew.notes ?? "");

  const scales = { acidity, sweetness, body };
  const recommendation = useMemo(
    () =>
      recommendTaste({
        acidity: acidity || undefined,
        sweetness: sweetness || undefined,
        body: body || undefined,
      }),
    [acidity, sweetness, body]
  );

  const toggleFlavor = (tag: string) => {
    setFlavorTags((current) =>
      current.includes(tag)
        ? current.filter((t) => t !== tag)
        : [...current, tag]
    );
  };

  const submit = () => {
    onSave({
      ...brew,
      acidity: acidity || undefined,
      sweetness: sweetness || undefined,
      body: body || undefined,
      flavorTags,
      rating: rating || undefined,
      notes: notes.trim() || undefined,
    });
  };

  return (
    <form
      className="space-y-5"
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      <div className="space-y-4">
        {TASTE_AXES.map((axis) => (
          <div key={axis.key}>
            <div className="mb-1.5 flex items-baseline justify-between">
              <span className="text-sm font-medium text-ink">{axis.label}</span>
              <span className="text-[11px] text-ink-subtle">
                {scales[axis.key] > 0 ? `${scales[axis.key]}/5` : axis.hint}
              </span>
            </div>
            <div className="flex gap-2">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() =>
                    axis.key === "acidity"
                      ? setAcidity(acidity === n ? 0 : n)
                      : axis.key === "sweetness"
                        ? setSweetness(sweetness === n ? 0 : n)
                        : setBody(body === n ? 0 : n)
                  }
                  aria-pressed={scales[axis.key] === n}
                  className={`flex-1 cursor-pointer rounded-xl border py-2.5 text-sm font-semibold transition-colors ${
                    scales[axis.key] === n
                      ? "border-accent bg-accent text-on-accent"
                      : "border-line bg-surface text-ink-muted hover:border-accent hover:text-accent"
                  }`}
                >
                  {n}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div>
        <label className={labelClass}>Flavors</label>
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
          placeholder="What worked? What would you change?"
          className={textareaClass}
        />
      </div>

      <div className="rounded-2xl border border-line bg-highlight-soft/60 p-3.5">
        <p className="mb-1 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-ink-muted">
          <Icon name="wrap" size={14} className="text-accent" />
          Suggestion
        </p>
        {recommendation ? (
          <>
            <p className="font-display text-sm font-semibold text-ink">
              {recommendation.title}
            </p>
            <p className="mt-0.5 text-xs leading-relaxed text-ink-muted">
              {recommendation.detail}
            </p>
          </>
        ) : (
          <p className="text-xs leading-relaxed text-ink-muted">
            Rate acidity, sweetness &amp; body to get a suggestion for your next
            brew.
          </p>
        )}
      </div>

      <div className="flex gap-2 pt-1">
        <button type="submit" className={primaryButtonClass}>
          Save taste
        </button>
        <button
          type="button"
          onClick={onSkip}
          className={secondaryButtonClass}
        >
          Skip
        </button>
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
