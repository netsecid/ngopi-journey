# AGENTS.md — ngopi (repo: ngopi-journey)

Mobile-first, local-first coffee journal. Next.js 16 App Router, React 19,
Tailwind CSS v4, TypeScript strict. No backend, no auth, no database — all data
lives on-device in IndexedDB.

## Architecture

- **Persistence**: IndexedDB via `lib/db.ts` (DB `ngopi`: stores `entries`,
  `recipes`, `kv`). `components/DataProvider.tsx` loads everything on mount,
  renders a loading screen until ready, keeps a synchronous in-memory view, and
  persists writes fire-and-forget.
- **Replace-all operations** (`importData`, `loadDemoData`, `clearAllData`) use
  `db.replaceAll` atomically. A fresh install is empty; demo data in `fixtures/`
  loads via Home's "Try the sample journey" or Settings.
- **Storage failure**: `DataProvider` exposes `storageError` (set when IDB fails
  to load or any write rejects). Home and Settings show a warning banner.
- **localStorage** is limited to UI/transient keys: `ngopi_theme`,
  `ngopi_pending_load` (one-shot recipe load handoff), and
  `ngopi_budget_thresholds` (dedupe map for notification thresholds).
  Preview-era `ngopi_recipes` is migrated into IndexedDB once and removed.
- **Journal entry model**: `lib/data/types.ts` (`JournalEntry`: `beans` | `cafe`
  | `brew` | `gear`). Budget, Wrap, remaining bean grams, spend breakdowns are
  computed views in `lib/data/selectors.ts` — never stored fields.
- **Budget reminders**: in-app nudges are derived on every render. Browser
  alerts are wired in `lib/notifications.ts`; a `useEffect` in `DataProvider`
  calls `maybeNotifyBudgetThreshold` whenever entries/goal/browserNotifications
  change. The Budget page only manages permission + the setting and handles the
  already-denied case explicitly (`requestPermission` may never settle when
  blocked).
- **Recipes**: built-ins in `lib/builtinRecipes.ts`; custom recipes in IndexedDB
  via `useData().recipes`. Share cards draw in `lib/recipeCard.ts` +
  `components/ShareRecipeModal.tsx` (custom recipes only).
- **Wrap**: `computeWrapStats` + `budgetTargetForWrap` (monthly goals scale ×12
  yearly; weekly goals scale by weeks in the range) → `lib/wrapCard.ts` canvas
  card + `components/WrapShareModal.tsx`.
- **Journal edit deep link**: the detail sheet links to `/<feature>?edit=<id>`.
  Feature pages read `window.location.search` in an effect (not
  `useSearchParams`, so no Suspense requirement), open the edit sheet, and strip
  the param with `history.replaceState`.
- **Share cards & site URL**: both cards use theme CSS variables and
  `SITE_URL` from `lib/site.ts`.
- **Footer**: `components/AppFooter.tsx` is shared by every page; the GitHub
  link (`REPO_URL`) points at `netsecid/ngopi-journey` — update it if the repo
  moves.
- **Analytics**: `app/layout.tsx` renders `<Analytics />` from
  `@vercel/analytics/next`. Reports anonymous page views on Vercel deployments
  only; never pass journal/local data to it.
- **Themes**: adding one means a complete `[data-theme]` token block in
  `app/globals.css` plus a `lib/themes.ts` entry. `--sans-font`,
  `--highlight`, and `--highlight-soft` are defined once in `:root` (defaulting
  to DM Sans / accent) and overridden per theme — e.g. Flow sets Poppins/Inter
  (`--font-poppins`/`--font-inter`, loaded in `app/layout.tsx`) and the yellow
  `--highlight` pair. Components can use `bg-highlight`/`bg-highlight-soft`.

## Commands

- `npm install`
- `npm run dev` — http://localhost:3000
- `npx tsc --noEmit`
- `npm run build` — full verification (no lint/test suite)

## Domain rules

- `BrewEntry.method` is method-agnostic. Pour-over = guided calculator in
  Recipes; espresso/moka/etc. are recording-only (method-specific fields like
  `yieldMl`/`pressureBar`).
- **Brew** (`app/brew/page.tsx`) is the experience: *Start a brew* → setup
  (method + recipe + amounts) → timer (pour-over `BrewTimer`, others
  `Stopwatch`) → done → taste review, OR *Log past brew* (detail sheet → taste).
  The taste review stores optional `acidity`/`sweetness`/`body` (1–5) +
  `flavorTags`/`rating`/`notes`; the suggestion card uses `recommendTaste`
  in `lib/data/selectors.ts`. `BrewTimer` accepts an `onComplete` callback.
- **Recipes** (`app/recipes/page.tsx`) is a library: built-ins + saved, create
  via `app/recipes/new/page.tsx`, load/start a brew via the `ngopi_pending_load`
  handoff into `/brew`. `lib/calculations.ts` has `planStandardV60` and
  `planFromRecipe` to resolve a recipe into timer steps. Built-ins can be hidden
  via `settings.hiddenBuiltinRecipeIds` and restored in one tap; the old
  `/recipes/calculator` route now redirects to `/brew`.
- Remaining bean grams = `bean.grams − sum(brew.doseGrams where beanId matches)`.
- Budget thresholds default to `[75, 90, 100]`; nudges appear on Home/Budget when
  `pct >= threshold`. Notifications fire once per threshold per period.
- Currency is per-user (`settings.currency`, default IDR) via `formatMoney`.
- Images compress to ~200px thumbnails (`lib/image.ts`) stored as data URLs.
- Backup JSON v2: `{ app, version, exportedAt, entries, recipes, goal, settings }`.
  `parseBackup` validates/coerces; older files without `recipes` still import.

## Gotchas

- **Locale-deterministic formatting** in `lib/format.ts` (`en-GB` dates,
  `id-ID`/`en-US` money) — do not use `undefined` locale or SSR hydration drifts.
- Date-dependent UI uses `useNow()` (`lib/useNow.ts`), null during SSR/first
  paint, so hydration stays stable.
- Tailwind v4 CSS-first: tokens in `app/globals.css`; never hardcode hex colors
  in components — use semantic utilities or theme vars (`var(--phase-7)` danger,
  `var(--success)` ok).
- Import alias `@/*` maps to repo root. Layout mobile-first (`max-w-md`).
- `navigator.storage.persist()` requested best-effort on load.
- PWA icons are committed: `public/icons/icon-192.png`, `icon-512.png`,
  `icon-maskable-512.png`, `app/apple-icon.png`, `app/favicon.ico`, and
  `app/icon.svg` (all derived from the ngopi cup mark).
- First-time local run still needs `npm install` (`node_modules` is gitignored).
