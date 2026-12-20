/**
 * Journal data model — derived from what the screens consume.
 *
 * Every feature writes into ONE journal of typed entries. Budget, Wrap,
 * remaining bean weight, and the Journal timeline are computed views
 * over this list — they are never stored fields.
 */

export type EntryType = "beans" | "cafe" | "brew" | "gear";

export type BrewMethod =
  | "Pour-over"
  | "Espresso"
  | "Moka pot"
  | "French press"
  | "AeroPress"
  | "Other";

export const BREW_METHODS: readonly BrewMethod[] = [
  "Pour-over",
  "Espresso",
  "Moka pot",
  "French press",
  "AeroPress",
  "Other",
];

export interface BaseEntry {
  id: string;
  type: EntryType;
  /** ISO local date-time, e.g. "2026-12-18T09:00:00" */
  createdAt: string;
  /** Purchase / spend amount (beans, cafe, gear). */
  cost?: number;
  /** 1–5 stars. */
  rating?: number;
  notes?: string;
  /** Small compressed data-URL thumbnail. */
  imageThumb?: string;
}

export interface BeanEntry extends BaseEntry {
  type: "beans";
  name: string;
  origin?: string;
  /** Total grams bought. */
  grams: number;
  source?: string;
}

export interface CafeEntry extends BaseEntry {
  type: "cafe";
  cafeName: string;
  menu: string;
  /** Free-text city / neighborhood. */
  location: string;
}

export interface BrewEntry extends BaseEntry {
  type: "brew";
  method: BrewMethod;
  /** Optional link to a bean lot — used to deduct remaining grams. */
  beanId?: string;
  /** Optional link to a saved recipe. */
  recipeId?: string;
  recipeName?: string;
  doseGrams: number;
  /** Pour-over / moka / immersion water. */
  waterMl?: number;
  /** Espresso yield out. */
  yieldMl?: number;
  ratio?: number;
  timeSeconds?: number;
  grindSize?: string;
  pressureBar?: number;
  /** Taste wheel descriptors. */
  flavorTags: string[];
  /** Acidity 1–5. */
  acidity?: number;
  /** Sweetness 1–5. */
  sweetness?: number;
  /** Body (mouthfeel) 1–5. */
  body?: number;
}

export interface TasteScales {
  acidity?: number;
  sweetness?: number;
  body?: number;
}

export interface GearEntry extends BaseEntry {
  type: "gear";
  item: string;
  category?: string;
}

export type JournalEntry = BeanEntry | CafeEntry | BrewEntry | GearEntry;

export type PurchasableEntry = BeanEntry | CafeEntry | GearEntry;

export interface BudgetGoal {
  amount: number;
  period: "monthly" | "weekly";
  /** Percent thresholds that trigger a reminder, e.g. [75, 90, 100]. */
  thresholds: number[];
}

export interface AppSettings {
  /** ISO 4217 currency code, default IDR. */
  currency: string;
  /** Last time the user exported a backup. */
  lastBackupAt?: string | null;
  /** Whether the user opted into browser notifications for budget thresholds. */
  browserNotifications?: boolean;
  /** Built-in recipe ids the user has hidden (restorable in Recipes). */
  hiddenBuiltinRecipeIds?: string[];
}

export const CURRENCIES: readonly { code: string; label: string }[] = [
  { code: "IDR", label: "Indonesian Rupiah (Rp)" },
  { code: "USD", label: "US Dollar ($)" },
  { code: "SGD", label: "Singapore Dollar (S$)" },
  { code: "MYR", label: "Malaysian Ringgit (RM)" },
  { code: "EUR", label: "Euro (€)" },
  { code: "GBP", label: "British Pound (£)" },
  { code: "AUD", label: "Australian Dollar (A$)" },
  { code: "JPY", label: "Japanese Yen (¥)" },
];

/** Flavor descriptors, loosely grouped like a compact taste wheel. */
export const FLAVOR_GROUPS: readonly {
  name: string;
  tags: readonly string[];
}[] = [
  {
    name: "Fruity & Floral",
    tags: ["Fruity", "Citrus", "Berry", "Floral", "Tea-like", "Winey"],
  },
  {
    name: "Sweet & Cocoa",
    tags: ["Sweet", "Caramel", "Chocolate", "Nutty"],
  },
  {
    name: "Roast & Spice",
    tags: ["Roasted", "Spice", "Earthy", "Herbal", "Smoky"],
  },
];

export const ALL_FLAVORS: readonly string[] = FLAVOR_GROUPS.flatMap(
  (group) => group.tags
);

export const GEAR_CATEGORIES: readonly string[] = [
  "Brewing",
  "Grinder",
  "Filters",
  "Accessories",
  "Beans Storage",
  "Other",
];
