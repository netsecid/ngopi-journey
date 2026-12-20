"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useData } from "@/components/DataProvider";
import AppHeader from "@/components/AppHeader";
import AppFooter from "@/components/AppFooter";
import BrewForm from "@/components/BrewForm";
import BrewResult from "@/components/BrewResult";
import ExperimentalForm from "@/components/ExperimentalForm";
import {
  buildExperimentalInput,
  calculateBrew,
  getExperimentalSteps,
  getTotalSeconds,
} from "@/lib/calculations";
import { setPendingLoad } from "@/lib/recipes";
import type { BrewInput, ExperimentalInput, SavedRecipe } from "@/lib/types";

const DEFAULT_INPUT: BrewInput = {
  coffeeWeight: 15,
  ratio: 15,
  grindSize: "Medium",
  brewMode: "hot",
  iceWeight: 60,
  processType: "Washed",
};

export default function NewRecipePage() {
  const { addRecipe } = useData();
  const router = useRouter();

  const [input, setInput] = useState<BrewInput>(DEFAULT_INPUT);
  const [isExperimental, setIsExperimental] = useState(false);
  const [expInput, setExpInput] = useState<ExperimentalInput>(() =>
    buildExperimentalInput(DEFAULT_INPUT)
  );
  const [recipeName, setRecipeName] = useState("");
  const [beanName, setBeanName] = useState("");
  const [savedRecipe, setSavedRecipe] = useState<SavedRecipe | null>(null);

  const result = useMemo(() => calculateBrew(input), [input]);
  const expSteps = useMemo(() => getExperimentalSteps(expInput), [expInput]);
  const expTotalSeconds = useMemo(
    () => getTotalSeconds(expInput.steps),
    [expInput.steps]
  );

  const handleToggleExperimental = () => {
    if (!isExperimental) setExpInput(buildExperimentalInput(input));
    setIsExperimental((v) => !v);
  };

  const handleSave = () => {
    if (!recipeName.trim() || !beanName.trim()) return;

    const saved: SavedRecipe = isExperimental
      ? {
          id: crypto.randomUUID(),
          name: recipeName.trim(),
          beanName: beanName.trim(),
          processType: expInput.processType,
          grindSize: expInput.grindSize,
          ratio:
            expInput.coffeeWeight > 0
              ? Math.round(expInput.totalWater / expInput.coffeeWeight)
              : 15,
          brewMode: expInput.brewMode,
          coffeeWeight: expInput.coffeeWeight,
          ...(expInput.brewMode === "ice" && { iceWeight: expInput.iceWeight }),
          isExperimental: true,
          customSteps: expInput.steps,
          temperature: expInput.temperature,
          createdAt: new Date().toISOString(),
        }
      : {
          id: crypto.randomUUID(),
          name: recipeName.trim(),
          beanName: beanName.trim(),
          processType: input.processType,
          grindSize: input.grindSize,
          ratio: input.ratio,
          brewMode: input.brewMode,
          coffeeWeight: input.coffeeWeight,
          ...(input.brewMode === "ice" && { iceWeight: input.iceWeight }),
          createdAt: new Date().toISOString(),
        };

    addRecipe(saved);
    setSavedRecipe(saved);
    setRecipeName("");
    setBeanName("");
  };

  const startBrew = () => {
    if (!savedRecipe) return;
    setPendingLoad(savedRecipe);
    router.push("/brew");
  };

  return (
    <main className="mx-auto max-w-md space-y-6 px-4 py-6 pb-12">
      <AppHeader title="New recipe" subtitle="Build a brew profile" backHref="/recipes" />

      {/* Saved success */}
      {savedRecipe && (
        <div className="space-y-2.5 rounded-2xl border border-line bg-accent-soft p-4">
          <p className="text-sm font-semibold text-ink">
            ✓ Saved &ldquo;{savedRecipe.name}&rdquo;
          </p>
          <p className="text-xs text-ink-muted">
            Ready to brew it, or keep creating?
          </p>
          <button
            type="button"
            onClick={startBrew}
            className="w-full cursor-pointer rounded-xl bg-accent py-3 text-sm font-semibold text-on-accent transition-colors hover:bg-accent-strong"
          >
            Start a brew with this recipe →
          </button>
          <button
            type="button"
            onClick={() => setSavedRecipe(null)}
            className="w-full cursor-pointer rounded-xl border border-line py-2.5 text-sm font-medium text-ink-muted transition-colors hover:bg-line-soft/40"
          >
            Save another recipe
          </button>
        </div>
      )}

      {/* Mode toggle */}
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium uppercase tracking-wider text-ink-muted">
          {isExperimental ? "Experimental Mode" : "Calculator Mode"}
        </span>
        <button
          onClick={handleToggleExperimental}
          className={`relative inline-flex h-6 w-11 cursor-pointer items-center rounded-full transition-colors duration-200 focus:outline-none ${
            isExperimental ? "bg-accent" : "bg-line"
          }`}
          aria-label="Toggle experimental mode"
          role="switch"
          aria-checked={isExperimental}
        >
          <span
            className={`inline-block h-4 w-4 rounded-full bg-white shadow transition-transform duration-200 ${
              isExperimental ? "translate-x-6" : "translate-x-1"
            }`}
          />
        </button>
      </div>

      {/* Form */}
      {isExperimental ? (
        <ExperimentalForm value={expInput} onChange={setExpInput} />
      ) : (
        <>
          <BrewForm input={input} onChange={setInput} />
          <BrewResult result={result} input={input} />
        </>
      )}

      {isExperimental && (
        <div className="space-y-2 rounded-2xl border border-line-soft bg-accent-soft p-4">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium uppercase tracking-wider text-ink-muted">
              Recipe Summary
            </p>
            <span className="text-xs text-ink-subtle">
              {expInput.steps.length} step{expInput.steps.length !== 1 ? "s" : ""} ·{" "}
              {formatTime(expTotalSeconds)} total
            </span>
          </div>
          <div className="grid grid-cols-3 gap-2 text-center">
            <SummaryCell label="Total" value={`${expInput.totalWater}ml`} />
            <SummaryCell label="Temp" value={`${expInput.temperature}°C`} accent />
            <SummaryCell
              label="Ratio"
              value={
                expInput.coffeeWeight > 0
                  ? `1:${Math.round(expInput.totalWater / expInput.coffeeWeight)}`
                  : "—"
              }
            />
          </div>
        </div>
      )}

      {/* Save recipe */}
      <div className="space-y-3 rounded-2xl border border-line bg-surface p-4">
        <h3 className="font-display font-semibold text-ink">
          Save Recipe{isExperimental ? " (Experimental)" : ""}
        </h3>
        <input
          type="text"
          placeholder="Recipe name (e.g. Morning Bright)"
          value={recipeName}
          onChange={(e) => setRecipeName(e.target.value)}
          className="w-full rounded-xl border border-line px-4 py-3 text-sm text-ink focus:border-transparent focus:outline-none focus:ring-2 focus:ring-accent"
        />
        <input
          type="text"
          placeholder="Bean name / origin"
          value={beanName}
          onChange={(e) => setBeanName(e.target.value)}
          className="w-full rounded-xl border border-line px-4 py-3 text-sm text-ink focus:border-transparent focus:outline-none focus:ring-2 focus:ring-accent"
        />
        <button
          onClick={handleSave}
          disabled={!recipeName.trim() || !beanName.trim()}
          className="w-full cursor-pointer rounded-xl bg-accent py-2.5 text-sm font-semibold text-on-accent transition-colors hover:bg-accent-strong disabled:opacity-40"
        >
          Save recipe
        </button>
      </div>

      <p className="text-center text-xs text-ink-subtle">
        <Link href="/recipes" className="text-accent underline-offset-2 hover:underline">
          Back to recipes
        </Link>
      </p>

      <AppFooter />
    </main>
  );
}

function formatTime(s: number): string {
  const m = Math.floor(s / 60);
  const sec = s % 60;
  return m > 0 ? `${m}:${sec.toString().padStart(2, "0")}` : `${s}s`;
}

function SummaryCell({
  label,
  value,
  accent,
}: {
  label: string;
  value: string;
  accent?: boolean;
}) {
  return (
    <div className="rounded-xl bg-surface py-2 shadow-sm">
      <p className="text-[10px] text-ink-muted">{label}</p>
      <p
        className={`text-sm font-semibold tabular-nums ${
          accent ? "text-accent" : "text-ink"
        }`}
      >
        {value}
      </p>
    </div>
  );
}
