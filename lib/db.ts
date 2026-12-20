import type { JournalEntry, BudgetGoal, AppSettings } from "@/lib/data/types";
import type { SavedRecipe } from "@/lib/types";

/**
 * Tiny promise-based IndexedDB layer (no dependencies).
 *
 * Stores:
 *  - entries  (keyPath "id") — the journal
 *  - recipes  (keyPath "id") — custom saved recipes (built-ins stay in code)
 *  - kv       (keyPath "key") — "goal" and "settings"
 */

const DB_NAME = "ngopi";
const DB_VERSION = 1;

const STORE_ENTRIES = "entries";
const STORE_RECIPES = "recipes";
const STORE_KV = "kv";

type DataStore = typeof STORE_ENTRIES | typeof STORE_RECIPES;

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("IndexedDB is unavailable in this browser."));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const database = request.result;
      if (!database.objectStoreNames.contains(STORE_ENTRIES)) {
        database.createObjectStore(STORE_ENTRIES, { keyPath: "id" });
      }
      if (!database.objectStoreNames.contains(STORE_RECIPES)) {
        database.createObjectStore(STORE_RECIPES, { keyPath: "id" });
      }
      if (!database.objectStoreNames.contains(STORE_KV)) {
        database.createObjectStore(STORE_KV, { keyPath: "key" });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(request.error ?? new Error("Could not open the local database."));
  });
}

let dbPromise: Promise<IDBDatabase> | null = null;

function db(): Promise<IDBDatabase> {
  if (!dbPromise) {
    dbPromise = openDB().catch((error) => {
      dbPromise = null;
      throw error;
    });
  }
  return dbPromise;
}

function requestToPromise<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(request.error ?? new Error("Local database request failed."));
  });
}

function transactionDone(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () =>
      reject(tx.error ?? new Error("Local database transaction failed."));
    tx.onabort = () =>
      reject(tx.error ?? new Error("Local database transaction aborted."));
  });
}

export async function getAll<T>(store: DataStore): Promise<T[]> {
  const database = await db();
  const tx = database.transaction(store, "readonly");
  const result = await requestToPromise(tx.objectStore(store).getAll());
  return result as T[];
}

export async function put<T>(store: DataStore, value: T): Promise<void> {
  const database = await db();
  const tx = database.transaction(store, "readwrite");
  tx.objectStore(store).put(value);
  await transactionDone(tx);
}

export async function remove(store: DataStore, key: string): Promise<void> {
  const database = await db();
  const tx = database.transaction(store, "readwrite");
  tx.objectStore(store).delete(key);
  await transactionDone(tx);
}

export async function replaceStore<T>(store: DataStore, values: T[]): Promise<void> {
  const database = await db();
  const tx = database.transaction(store, "readwrite");
  const objectStore = tx.objectStore(store);
  objectStore.clear();
  for (const value of values) objectStore.put(value);
  await transactionDone(tx);
}

export async function getKV<T>(key: string): Promise<T | undefined> {
  const database = await db();
  const tx = database.transaction(STORE_KV, "readonly");
  const result = await requestToPromise(
    tx.objectStore(STORE_KV).get(key) as IDBRequest<
      { key: string; value: T } | undefined
    >
  );
  return result?.value;
}

export async function setKV<T>(key: string, value: T): Promise<void> {
  const database = await db();
  const tx = database.transaction(STORE_KV, "readwrite");
  tx.objectStore(STORE_KV).put({ key, value });
  await transactionDone(tx);
}

export interface StoredData {
  entries: JournalEntry[];
  recipes: SavedRecipe[];
  goal: BudgetGoal | null;
  settings: AppSettings;
}

/** Read every store in one go. Missing goal/settings come back null so the
 *  caller can apply defaults. */
export async function loadAll(): Promise<{
  entries: JournalEntry[];
  recipes: SavedRecipe[];
  goal: BudgetGoal | null;
  settings: AppSettings | null;
}> {
  const [entries, recipes, goal, settings] = await Promise.all([
    getAll<JournalEntry>(STORE_ENTRIES),
    getAll<SavedRecipe>(STORE_RECIPES),
    getKV<BudgetGoal | null>("goal"),
    getKV<AppSettings>("settings"),
  ]);
  return {
    entries,
    recipes,
    goal: goal ?? null,
    settings: settings ?? null,
  };
}

/** Atomically replace the whole database (import, demo seed, clear). */
export async function replaceAll(data: StoredData): Promise<void> {
  const database = await db();
  const tx = database.transaction([STORE_ENTRIES, STORE_RECIPES, STORE_KV], "readwrite");

  const entriesStore = tx.objectStore(STORE_ENTRIES);
  entriesStore.clear();
  for (const entry of data.entries) entriesStore.put(entry);

  const recipesStore = tx.objectStore(STORE_RECIPES);
  recipesStore.clear();
  for (const recipe of data.recipes) recipesStore.put(recipe);

  const kvStore = tx.objectStore(STORE_KV);
  kvStore.put({ key: "goal", value: data.goal });
  kvStore.put({ key: "settings", value: data.settings });

  await transactionDone(tx);
}
