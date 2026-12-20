import { SavedRecipe } from "@/lib/types";

/**
 * Recipe helpers that are NOT persistence:
 *  - the cross-page "load this recipe" handoff (transient localStorage slot)
 *  - JSON import validation + legacy-format migration
 *  - JSON export download
 *
 * Persistence itself lives in IndexedDB via DataProvider (lib/db.ts).
 */

const PENDING_KEY = "ngopi_pending_load";
/** Preview-era localStorage key — migrated into IndexedDB once, then removed. */
const LEGACY_RECIPES_KEY = "ngopi_recipes";

export function setPendingLoad(recipe: SavedRecipe): void {
  localStorage.setItem(PENDING_KEY, JSON.stringify(recipe));
}

export function consumePendingLoad(): SavedRecipe | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(PENDING_KEY);
    if (!raw) return null;
    localStorage.removeItem(PENDING_KEY);
    return JSON.parse(raw) as SavedRecipe;
  } catch {
    return null;
  }
}

/** Download recipes as a JSON file */
export function exportRecipesFile(recipes: SavedRecipe[]): void {
  const json = JSON.stringify(recipes, null, 2);
  const blob = new Blob([json], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `ngopi-recipes-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

export type ParseRecipesResult =
  | { ok: true; recipes: SavedRecipe[]; skipped: number }
  | { ok: false; error: string };

/**
 * Validate a JSON string expected to be an array of recipes.
 * Accepts both the old `custom*` field format and the new `customSteps[]` format.
 * Does not persist anything — the caller merges/saves the returned recipes.
 */
export function parseRecipesImport(jsonText: string): ParseRecipesResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonText);
  } catch {
    return { ok: false, error: "Invalid JSON file." };
  }

  if (!Array.isArray(parsed)) {
    return { ok: false, error: "Expected an array of recipes." };
  }

  const incoming = parsed as SavedRecipe[];
  const required: (keyof SavedRecipe)[] = ["id", "name", "ratio", "grindSize", "brewMode"];
  const valid = incoming.filter(
    (r) =>
      !!r &&
      typeof r === "object" &&
      required.every((key) => key in r) &&
      typeof r.id === "string" &&
      typeof r.name === "string"
  );

  if (valid.length === 0) {
    return { ok: false, error: "No valid recipes found in file." };
  }

  const recipes = valid.map(migrateRecipe);
  return {
    ok: true,
    recipes,
    skipped: incoming.length - valid.length,
  };
}

/**
 * Migrate a recipe from the old pre-Option-C format (custom* scalar fields)
 * to the new customSteps[] format. No-op if already in new format.
 */
export function migrateRecipe(r: SavedRecipe): SavedRecipe {
  if (!r.isExperimental || r.customSteps) return r;

  const old = r as SavedRecipe & {
    customBloomWater?: number;
    customPour1Water?: number;
    customPour2Water?: number;
    customBloomEnd?: number;
    customPour1End?: number;
    customPour2End?: number;
  };

  const bloomDur = old.customBloomEnd ?? 45;
  const pour1Dur = (old.customPour1End ?? 90) - bloomDur;
  const pour2Dur = (old.customPour2End ?? 150) - (old.customPour1End ?? 90);

  return {
    ...r,
    customSteps: [
      {
        id: crypto.randomUUID(),
        name: "Bloom",
        waterAmount: old.customBloomWater ?? 0,
        duration: bloomDur,
      },
      {
        id: crypto.randomUUID(),
        name: "Pour 1",
        waterAmount: old.customPour1Water ?? 0,
        duration: Math.max(1, pour1Dur),
      },
      {
        id: crypto.randomUUID(),
        name: "Pour 2",
        waterAmount: old.customPour2Water ?? 0,
        duration: Math.max(1, pour2Dur),
      },
    ],
  };
}

/** Recipes saved in the preview build's localStorage (for one-time migration). */
export function readLegacyLocalRecipes(): SavedRecipe[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(LEGACY_RECIPES_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return (parsed as SavedRecipe[]).map(migrateRecipe);
  } catch {
    return [];
  }
}

export function clearLegacyLocalRecipes(): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem(LEGACY_RECIPES_KEY);
  } catch {
    // ignore
  }
}
