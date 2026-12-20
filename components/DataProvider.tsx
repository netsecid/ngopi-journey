"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import type {
  AppSettings,
  BudgetGoal,
  JournalEntry,
} from "@/lib/data/types";
import type { SavedRecipe } from "@/lib/types";
import { budgetStatus, sortEntriesDesc } from "@/lib/data/selectors";
import { maybeNotifyBudgetThreshold } from "@/lib/notifications";
import {
  clearLegacyLocalRecipes,
  readLegacyLocalRecipes,
} from "@/lib/recipes";
import * as db from "@/lib/db";
import { FIXTURE_ENTRIES } from "@/fixtures/entries";
import { FIXTURE_GOAL } from "@/fixtures/goal";
import { FIXTURE_SETTINGS } from "@/fixtures/settings";
import NgopiMark from "@/components/NgopiMark";

/**
 * Local-first data store backed by IndexedDB (lib/db.ts).
 *
 * The provider exposes a synchronous in-memory view of the data and
 * fire-and-forget writes to IndexedDB, so screens stay simple while every
 * change is persisted on-device. Export/import and demo seeding replace the
 * whole database atomically. Nothing is uploaded anywhere.
 */

export interface DataSnapshot {
  entries: JournalEntry[];
  recipes: SavedRecipe[];
  goal: BudgetGoal | null;
  settings: AppSettings;
}

export const DEFAULT_SETTINGS: AppSettings = {
  currency: "IDR",
  lastBackupAt: null,
  browserNotifications: false,
  hiddenBuiltinRecipeIds: [],
};

interface DataContextValue {
  entries: JournalEntry[];
  recipes: SavedRecipe[];
  goal: BudgetGoal | null;
  settings: AppSettings;
  /** Set when local persistence is unavailable or a write failed. */
  storageError: string | null;
  addEntry: (entry: JournalEntry) => void;
  updateEntry: (entry: JournalEntry) => void;
  deleteEntry: (id: string) => void;
  addRecipe: (recipe: SavedRecipe) => void;
  updateRecipe: (recipe: SavedRecipe) => void;
  deleteRecipe: (id: string) => void;
  setGoal: (goal: BudgetGoal | null) => void;
  updateSettings: (patch: Partial<AppSettings>) => void;
  importData: (snapshot: DataSnapshot) => Promise<void>;
  loadDemoData: () => Promise<void>;
  clearAllData: () => Promise<void>;
}

const DataContext = createContext<DataContextValue | null>(null);

export default function DataProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [entries, setEntries] = useState<JournalEntry[]>([]);
  const [recipes, setRecipes] = useState<SavedRecipe[]>([]);
  const [goal, setGoalState] = useState<BudgetGoal | null>(null);
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [storageError, setStorageError] = useState<string | null>(null);

  const persist = (work: Promise<void>) => {
    work.catch((error) => {
      console.error("[ngopi] Could not save change locally:", error);
      setStorageError(
        "Couldn't write to local storage — recent changes may not survive a reload."
      );
    });
  };

  // Load everything from IndexedDB once, on the client.
  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      let snapshot: DataSnapshot = {
        entries: [],
        recipes: [],
        goal: null,
        settings: DEFAULT_SETTINGS,
      };

      try {
        const stored = await db.loadAll();

        let loadedRecipes = stored.recipes;
        // One-time migration of recipes saved by the preview build (localStorage).
        const legacy = readLegacyLocalRecipes();
        if (legacy.length > 0) {
          const existingIds = new Set(loadedRecipes.map((r) => r.id));
          const toAdd = legacy.filter((r) => !existingIds.has(r.id));
          if (toAdd.length > 0) {
            loadedRecipes = [...loadedRecipes, ...toAdd];
            await db.replaceStore("recipes", loadedRecipes);
          }
          clearLegacyLocalRecipes();
        }

        snapshot = {
          entries: sortEntriesDesc(stored.entries),
          recipes: loadedRecipes,
          goal: stored.goal,
          settings: { ...DEFAULT_SETTINGS, ...(stored.settings ?? {}) },
        };
      } catch (error) {
        console.error(
          "[ngopi] Could not read local data; starting with an empty journal.",
          error
        );
        if (!cancelled) {
          setStorageError(
            "This browser blocked local storage, so changes won't be saved after you reload."
          );
        }
      }

      if (cancelled) return;
      setEntries(snapshot.entries);
      setRecipes(snapshot.recipes);
      setGoalState(snapshot.goal);
      setSettings(snapshot.settings);
      setReady(true);

      // Ask the browser not to evict our data under storage pressure.
      try {
        await navigator.storage?.persist?.();
      } catch {
        // Best-effort only.
      }
    };

    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  // Announce newly crossed budget thresholds while the app is open.
  useEffect(() => {
    if (!ready || !goal || !settings.browserNotifications) return;
    if (
      typeof Notification === "undefined" ||
      Notification.permission !== "granted"
    ) {
      return;
    }
    maybeNotifyBudgetThreshold(
      budgetStatus(entries, goal, new Date()),
      settings.currency
    );
  }, [ready, entries, goal, settings.browserNotifications, settings.currency]);

  const addEntry = (entry: JournalEntry) => {
    setEntries((current) => [entry, ...current]);
    persist(db.put("entries", entry));
  };

  const updateEntry = (updated: JournalEntry) => {
    setEntries((current) =>
      current.map((entry) => (entry.id === updated.id ? updated : entry))
    );
    persist(db.put("entries", updated));
  };

  const deleteEntry = (id: string) => {
    setEntries((current) => current.filter((entry) => entry.id !== id));
    persist(db.remove("entries", id));
  };

  const addRecipe = (recipe: SavedRecipe) => {
    setRecipes((current) => [...current, recipe]);
    persist(db.put("recipes", recipe));
  };

  const updateRecipe = (updated: SavedRecipe) => {
    setRecipes((current) =>
      current.map((recipe) => (recipe.id === updated.id ? updated : recipe))
    );
    persist(db.put("recipes", updated));
  };

  const deleteRecipe = (id: string) => {
    setRecipes((current) => current.filter((recipe) => recipe.id !== id));
    persist(db.remove("recipes", id));
  };

  const setGoal = (next: BudgetGoal | null) => {
    setGoalState(next);
    persist(db.setKV("goal", next));
  };

  const updateSettings = (patch: Partial<AppSettings>) => {
    const next = { ...settings, ...patch };
    setSettings(next);
    persist(db.setKV("settings", next));
  };

  const applySnapshot = async (snapshot: DataSnapshot) => {
    const normalized: DataSnapshot = {
      entries: sortEntriesDesc(snapshot.entries),
      recipes: snapshot.recipes,
      goal: snapshot.goal,
      settings: { ...DEFAULT_SETTINGS, ...snapshot.settings },
    };
    await db.replaceAll(normalized);
    setEntries(normalized.entries);
    setRecipes(normalized.recipes);
    setGoalState(normalized.goal);
    setSettings(normalized.settings);
  };

  const importData = async (snapshot: DataSnapshot) => {
    await applySnapshot(snapshot);
  };

  const loadDemoData = async () => {
    await applySnapshot({
      entries: FIXTURE_ENTRIES,
      recipes: [],
      goal: FIXTURE_GOAL,
      settings: FIXTURE_SETTINGS,
    });
  };

  const clearAllData = async () => {
    await applySnapshot({
      entries: [],
      recipes: [],
      goal: null,
      settings: DEFAULT_SETTINGS,
    });
  };

  if (!ready) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-3 px-6 text-center">
        <NgopiMark className="h-12 w-12 animate-pulse" />
        <p className="text-sm text-ink-muted">Loading your coffee journey…</p>
      </div>
    );
  }

  const value: DataContextValue = {
    entries,
    recipes,
    goal,
    settings,
    storageError,
    addEntry,
    updateEntry,
    deleteEntry,
    addRecipe,
    updateRecipe,
    deleteRecipe,
    setGoal,
    updateSettings,
    importData,
    loadDemoData,
    clearAllData,
  };

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export function useData(): DataContextValue {
  const context = useContext(DataContext);
  if (!context) {
    throw new Error("useData must be used inside DataProvider");
  }
  return context;
}
