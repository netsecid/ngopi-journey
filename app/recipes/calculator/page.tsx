"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import BrewForm from "@/components/BrewForm";
import BrewResult from "@/components/BrewResult";
import BrewTimer from "@/components/BrewTimer";
import ExperimentalForm from "@/components/ExperimentalForm";
import ThemePicker from "@/components/ThemePicker";
import AppFooter from "@/components/AppFooter";
import DripperMark from "@/components/DripperMark";
import Icon from "@/components/Icon";
import { BrewInput, ExperimentalInput, SavedRecipe } from "@/lib/types";
import {
  calculateBrew,
  getBrewSteps,
  buildExperimentalInput,
  buildExperimentalFromRecipe,
  getExperimentalSteps,
  getTotalSeconds,
} from "@/lib/calculations";
import { consumePendingLoad } from "@/lib/recipes";
import { useData } from "@/components/DataProvider";

const DEFAULT_INPUT: BrewInput = {
  coffeeWeight: 15,
  ratio: 15,
  grindSize: "Medium",
  brewMode: "hot",
  iceWeight: 60,
  processType: "Washed",
};

export default function CalculatorPage() {
  const { addRecipe: saveRecipe, updateRecipe } = useData();
  const [input, setInput] = useState<BrewInput>(DEFAULT_INPUT);
  const [isExperimental, setIsExperimental] = useState(false);
  const [expInput, setExpInput] = useState<ExperimentalInput>(() =>
    buildExperimentalInput(DEFAULT_INPUT)
  );

  const [showTimer, setShowTimer] = useState(false);
  const [timerKey, setTimerKey] = useState(0);
  const [savingRecipe, setSavingRecipe] = useState(false);
  const [recipeName, setRecipeName] = useState("");
  const [beanName, setBeanName] = useState("");
  const [savedFlash, setSavedFlash] = useState<
    null | "saved" | "updated"
  >(null);
  const [loadedRecipe, setLoadedRecipe] = useState<SavedRecipe | null>(null);

  // Apply recipe loaded from the recipes page
  useEffect(() => {
    const pending = consumePendingLoad();
    if (!pending) return;

    if (pending.steps || pending.customSteps) {
      const steps = pending.steps ?? pending.customSteps!;
      setExpInput(
        buildExperimentalFromRecipe({
          coffeeWeight: pending.coffeeWeight ?? 15,
          totalWater: Math.round((pending.coffeeWeight ?? 15) * pending.ratio),
          ratio: pending.ratio,
          grindSize: pending.grindSize,
          processType: pending.processType,
          brewMode: pending.brewMode,
          steps,
          temperature: pending.temperature,
          iceWeight: pending.iceWeight,
        })
      );
      setIsExperimental(true);
      if (!pending.isBuiltIn) {
        setLoadedRecipe(pending);
      }
    } else {
      setInput((prev) => ({
        ...prev,
        coffeeWeight: pending.coffeeWeight ?? prev.coffeeWeight,
        ratio: pending.ratio,
        grindSize: pending.grindSize,
        brewMode: pending.brewMode,
        processType: pending.processType,
        iceWeight: pending.iceWeight ?? prev.iceWeight,
      }));
      setIsExperimental(false);
      setLoadedRecipe(pending);
    }
  }, []);

  const flashFor = (kind: "saved" | "updated") => {
    setSavedFlash(kind);
    setTimeout(() => setSavedFlash(null), 2000);
  };

  const result = useMemo(() => calculateBrew(input), [input]);
  const steps = useMemo(() => getBrewSteps(result), [result]);

  const expSteps = useMemo(() => getExperimentalSteps(expInput), [expInput]);
  const expTotalSeconds = useMemo(() => getTotalSeconds(expInput.steps), [expInput.steps]);

  const activeSteps = isExperimental ? expSteps : steps;
  const activeTotalSeconds = isExperimental ? expTotalSeconds : 150;

  const handleToggleExperimental = () => {
    if (!isExperimental) {
      setExpInput(buildExperimentalInput(input));
      setShowTimer(false);
    }
    setIsExperimental((v) => !v);
  };

  const handleStartBrew = () => {
    setShowTimer(true);
    setTimerKey((k) => k + 1);
  };

  const handleSave = () => {
    if (!recipeName.trim() || !beanName.trim()) return;

    if (isExperimental) {
      saveRecipe({
        id: crypto.randomUUID(),
        name: recipeName.trim(),
        beanName: beanName.trim(),
        processType: expInput.processType,
        grindSize: expInput.grindSize,
        ratio: expInput.coffeeWeight > 0
          ? Math.round(expInput.totalWater / expInput.coffeeWeight)
          : 15,
        brewMode: expInput.brewMode,
        coffeeWeight: expInput.coffeeWeight,
        ...(expInput.brewMode === "ice" && { iceWeight: expInput.iceWeight }),
        isExperimental: true,
        customSteps: expInput.steps,
        temperature: expInput.temperature,
        createdAt: new Date().toISOString(),
      });
    } else {
      saveRecipe({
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
      });
    }

    setRecipeName("");
    setBeanName("");
    setSavingRecipe(false);
    setLoadedRecipe(null);
    flashFor("saved");
  };

  const handleUpdate = () => {
    if (!loadedRecipe) return;

    const identity = {
      id: loadedRecipe.id,
      name: loadedRecipe.name,
      beanName: loadedRecipe.beanName,
      createdAt: loadedRecipe.createdAt,
      ...(loadedRecipe.author !== undefined && { author: loadedRecipe.author }),
      ...(loadedRecipe.notes !== undefined && { notes: loadedRecipe.notes }),
    };

    const updated: SavedRecipe = isExperimental
      ? {
          ...identity,
          processType: expInput.processType,
          grindSize: expInput.grindSize,
          ratio:
            expInput.coffeeWeight > 0
              ? Math.round(expInput.totalWater / expInput.coffeeWeight)
              : 15,
          brewMode: expInput.brewMode,
          coffeeWeight: expInput.coffeeWeight,
          ...(expInput.brewMode === "ice"
            ? { iceWeight: expInput.iceWeight }
            : {}),
          isExperimental: true,
          customSteps: expInput.steps,
          temperature: expInput.temperature,
        }
      : {
          ...identity,
          processType: input.processType,
          grindSize: input.grindSize,
          ratio: input.ratio,
          brewMode: input.brewMode,
          coffeeWeight: input.coffeeWeight,
          ...(input.brewMode === "ice" ? { iceWeight: input.iceWeight } : {}),
        };

    updateRecipe(updated);
    setLoadedRecipe(updated);
    flashFor("updated");
  };

  return (
    <main className="mx-auto max-w-md space-y-6 px-4 py-6 pb-12">
      {/* Header */}
      <div className="flex items-center gap-2">
        <Link
          href="/recipes"
          aria-label="Back to recipes"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-line text-ink-muted transition-colors hover:bg-accent-soft hover:text-accent"
        >
          <Icon name="chevron-left" size={18} />
        </Link>
        <DripperMark className="h-8 w-8 flex-shrink-0" />
        <div className="min-w-0 flex-1">
          <h1 className="font-display text-xl font-bold leading-tight tracking-tight text-ink">
            Pour-over Calculator
          </h1>
          <p className="text-xs text-ink-subtle">
            seduh manual · V60 recipes & timer
          </p>
        </div>
        <ThemePicker />
      </div>

      {/* Saved flash */}
      {savedFlash && (
        <div className="rounded-xl bg-ink py-2.5 text-center text-sm text-on-ink">
          {savedFlash === "updated" ? "Recipe updated!" : "Recipe saved!"}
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

      {/* Experimental summary */}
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
          <div className="space-y-1 border-t border-line-soft pt-2 text-sm">
            {expInput.steps.map((s, i) => {
              let cursor = 0;
              for (let j = 0; j < i; j++) cursor += expInput.steps[j].duration;
              const startSec = cursor;
              const endSec = cursor + s.duration;
              return (
                <div key={s.id} className="flex items-center justify-between">
                  <span className="mr-2 truncate text-ink-muted">{s.name}</span>
                  <span className="flex-shrink-0 font-medium tabular-nums text-ink">
                    {s.waterAmount}ml{" "}
                    <span className="text-xs font-normal text-ink-subtle">
                      {formatTime(startSec)}–{formatTime(endSec)}
                    </span>
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Save / Update recipe */}
      {!savingRecipe ? (
        loadedRecipe ? (
          <div className="space-y-1.5">
            <div className="flex gap-2">
              <button
                onClick={handleUpdate}
                disabled={savedFlash === "updated"}
                className={`flex-1 cursor-pointer rounded-xl border py-2.5 text-sm font-semibold transition-colors duration-150 ${
                  savedFlash === "updated"
                    ? "cursor-default border-success bg-success text-on-success"
                    : "border-accent bg-accent text-on-accent hover:bg-accent-strong"
                }`}
                title={`Overwrite "${loadedRecipe.name}"`}
                aria-live="polite"
              >
                {savedFlash === "updated" ? "✓ Updated" : "Update Recipe"}
              </button>
              <button
                onClick={() => setSavingRecipe(true)}
                className="flex-1 cursor-pointer rounded-xl border border-line py-2.5 text-sm text-ink-muted transition-colors duration-150 hover:bg-line-soft/40"
              >
                + Save as Recipe
              </button>
            </div>
            <p className="text-center text-xs text-ink-subtle">
              {savedFlash === "updated" ? (
                <span className="font-medium text-success">
                  Saved changes to &ldquo;{loadedRecipe.name}&rdquo;
                </span>
              ) : (
                <>
                  Editing{" "}
                  <span className="font-medium text-ink-muted">
                    &ldquo;{loadedRecipe.name}&rdquo;
                  </span>
                </>
              )}
            </p>
          </div>
        ) : (
          <button
            onClick={() => setSavingRecipe(true)}
            className="w-full cursor-pointer rounded-xl border border-line py-2.5 text-sm text-ink-muted transition-colors duration-150 hover:bg-line-soft/40"
          >
            + Save as Recipe
          </button>
        )
      ) : (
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
          <div className="flex gap-2">
            <button
              onClick={handleSave}
              disabled={!recipeName.trim() || !beanName.trim()}
              className="flex-1 cursor-pointer rounded-xl bg-accent py-2.5 text-sm font-semibold text-on-accent transition-colors hover:bg-accent-strong disabled:opacity-40"
            >
              Save
            </button>
            <button
              onClick={() => setSavingRecipe(false)}
              className="cursor-pointer rounded-xl border border-line px-4 py-2.5 text-sm text-ink-muted transition-colors hover:bg-line-soft/40"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Start Brew / Timer */}
      {!showTimer ? (
        <button
          onClick={handleStartBrew}
          className="w-full cursor-pointer rounded-2xl bg-ink py-4 text-base font-semibold tracking-wide text-on-ink transition-colors duration-150 hover:bg-ink/90"
          style={{ fontFamily: "var(--display-font), Georgia, serif" }}
        >
          Start Brewing →
        </button>
      ) : (
        <div className="rounded-2xl border border-line bg-surface/60 p-5">
          <div className="mb-5 flex items-center justify-between">
            <h2
              className="font-semibold text-ink"
              style={{ fontFamily: "var(--display-font), Georgia, serif" }}
            >
              Brew Timer
            </h2>
            <button
              onClick={() => setShowTimer(false)}
              className="cursor-pointer px-2 py-1 text-xs text-ink-subtle transition-colors hover:text-ink-muted"
            >
              ✕ Close
            </button>
          </div>
          <BrewTimer
            key={timerKey}
            steps={activeSteps}
            totalSeconds={activeTotalSeconds}
          />
        </div>
      )}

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
