"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import AppHeader from "@/components/AppHeader";
import AppFooter from "@/components/AppFooter";
import { useData } from "@/components/DataProvider";
import DripperMark from "@/components/DripperMark";
import Icon from "@/components/Icon";
import RecipeCard from "@/components/RecipeCard";
import ShareRecipeModal from "@/components/ShareRecipeModal";
import { SavedRecipe } from "@/lib/types";
import {
  setPendingLoad,
  exportRecipesFile,
  parseRecipesImport,
} from "@/lib/recipes";
import { BUILTIN_RECIPES } from "@/lib/builtinRecipes";

export default function RecipesPage() {
  const { recipes, addRecipe, deleteRecipe } = useData();
  const [importStatus, setImportStatus] = useState<string | null>(null);
  const [shareRecipe, setShareRecipe] = useState<SavedRecipe | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

  const handleDelete = (id: string) => {
    deleteRecipe(id);
  };

  const handleLoad = (recipe: SavedRecipe) => {
    setPendingLoad(recipe);
    router.push("/recipes/calculator");
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const text = ev.target?.result as string;
      const result = parseRecipesImport(text);
      if (result.ok) {
        const existingIds = new Set(recipes.map((r) => r.id));
        const toAdd = result.recipes.filter((r) => !existingIds.has(r.id));
        toAdd.forEach(addRecipe);
        const skipped =
          result.skipped + (result.recipes.length - toAdd.length);
        setImportStatus(
          `✓ Imported ${toAdd.length} recipe${toAdd.length !== 1 ? "s" : ""}${
            skipped > 0 ? ` (${skipped} skipped)` : ""
          }.`
        );
      } else {
        setImportStatus(`✗ ${result.error}`);
      }
      setTimeout(() => setImportStatus(null), 4000);
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  return (
    <main className="mx-auto max-w-md space-y-6 px-4 py-6 pb-12">
      <AppHeader
        title="Recipes"
        subtitle="Brew profiles & featured methods"
        backHref="/"
      />

      {/* Calculator entry */}
      <Link
        href="/recipes/calculator"
        className="flex items-center gap-3 rounded-3xl border border-line bg-surface p-4 transition-colors hover:border-accent/40 hover:bg-accent-soft"
      >
        <DripperMark className="h-10 w-10 shrink-0" />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-ink">
            V60 Calculator & Timer
          </p>
          <p className="text-xs text-ink-subtle">
            seduh manual — calculate a brew and run the step-by-step timer
          </p>
        </div>
        <Icon name="chevron-right" size={18} className="shrink-0 text-accent" />
      </Link>

      {/* ── Featured Methods ── */}
      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <h2 className="font-display text-sm font-semibold text-ink">
            Featured Methods
          </h2>
          <span className="rounded-full border border-line-soft bg-accent-soft px-2 py-0.5 text-xs text-ink-subtle">
            {BUILTIN_RECIPES.length} recipes
          </span>
        </div>
        <p className="-mt-1 text-xs leading-relaxed text-ink-subtle">
          Curated recipes with real step-by-step timing. Loading one opens it in
          Experimental Mode with the correct steps pre-filled. Tap{" "}
          <span className="font-semibold">i</span> to read method notes.
        </p>
        <div className="space-y-3">
          {BUILTIN_RECIPES.map((recipe) => (
            <RecipeCard key={recipe.id} recipe={recipe} onLoad={handleLoad} />
          ))}
        </div>
      </section>

      <hr className="border-line-soft" />

      {/* ── My Recipes ── */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <h2 className="font-display text-sm font-semibold text-ink">
              My Recipes
            </h2>
            {recipes.length > 0 && (
              <span className="rounded-full border border-line-soft bg-accent-soft px-2 py-0.5 text-xs text-ink-subtle">
                {recipes.length}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => exportRecipesFile(recipes)}
              disabled={recipes.length === 0}
              className="cursor-pointer rounded-lg border border-line px-3 py-1.5 text-xs text-ink-muted transition-colors hover:bg-line-soft/60 disabled:cursor-not-allowed disabled:opacity-40"
              title="Download recipes as JSON"
            >
              Export
            </button>
            <button
              onClick={() => fileInputRef.current?.click()}
              className="cursor-pointer rounded-lg border border-line px-3 py-1.5 text-xs text-ink-muted transition-colors hover:bg-line-soft/60"
              title="Import recipes from JSON"
            >
              Import
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              onChange={handleImportFile}
              className="hidden"
              aria-hidden="true"
            />
          </div>
        </div>

        {importStatus && (
          <div
            className={`rounded-xl py-2.5 text-center text-sm ${
              importStatus.startsWith("✓")
                ? "bg-ink text-on-ink"
                : "bg-accent text-on-accent"
            }`}
          >
            {importStatus}
          </div>
        )}

        {recipes.length === 0 ? (
          <div className="py-10 text-center">
            <div className="mb-4 font-display text-4xl font-bold text-accent">
              ~
            </div>
            <p className="text-sm font-medium text-ink-muted">
              No recipes saved yet.
            </p>
            <p className="mt-1 text-sm text-ink-subtle">
              Brew something in the calculator, then save it.
            </p>
            <Link
              href="/recipes/calculator"
              className="mt-5 inline-block rounded-xl bg-accent px-5 py-2.5 text-sm font-semibold text-on-accent transition-colors hover:bg-accent-strong"
            >
              Open the calculator →
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            {recipes.map((recipe) => (
              <RecipeCard
                key={recipe.id}
                recipe={recipe}
                onDelete={handleDelete}
                onLoad={handleLoad}
                onShare={setShareRecipe}
              />
            ))}
          </div>
        )}
      </section>

      <AppFooter />

      {shareRecipe && (
        <ShareRecipeModal
          recipe={shareRecipe}
          onClose={() => setShareRecipe(null)}
        />
      )}
    </main>
  );
}
