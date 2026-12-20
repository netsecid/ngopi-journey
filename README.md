# ngopi — your coffee journey

A local-first, mobile-first coffee journal: track beans, cafe visits, brews
(including the pour-over calculator ported from seduhmanual as **Recipes**),
gear, a coffee budget, and a monthly/yearly **Wrap**.

## Features

- **Home** — tile launcher, budget/backup nudges, this-month summary, first-run welcome.
- **Journal** — every entry on one timeline (filter by type), detail sheet, delete,
  one-tap "Edit in …" deep link to the owning feature.
- **Beans / Cafe Hop / Gear** — purchase & visit tracking with costs, ratings,
  notes, optional compressed thumbnail images, and live remaining-grams for beans.
- **Brew** — the full experience: start a brew, run the timer/countdown
  (step timer for pour-over, stopwatch for espresso & others), then rate how it
  tasted — acidity / sweetness / body (1–5), flavor tags, rating, notes — with a
  live suggestion. Or log a past cup without the timer.
- **Recipes** — a recipe library: curated built-in methods (hidable & restorable),
  and your own saved recipes with **share cards** (PNG download / Web Share).
  Create recipes, then start a brew straight from one.
- **Budget** — monthly or weekly limit with thresholds (75/90/100%), in-app
  nudges, breakdown by category, and browser alerts while the app is open.
- **Wrap** — monthly/yearly review (spend, brews, cafes, cities, flavors,
  highlights, budget vs actual) with a shareable canvas card.
- **Guide** — brewing basics, a tasting guide, recipes & brewing help, and an
  about/FAQ.
- **Themes** — six palettes plus a new **Flow** theme (Poppins/Inter, warm tan
  accent, highlighter yellow) inspired by Flo Recipes.
- **Settings** — per-user currency (IDR default), full JSON backup export/import,
  load sample journey, clear all data, theme picker in every header.
- All data persists on-device in IndexedDB — no account, no server, no tracking.
  Fresh installs start empty; load the sample journey to explore.

## Status

- Persistence, unified recipe storage, backup/import, share cards, budget
  reminders, and weekly-goal Wrap support are implemented.
- PWA icons are included: `public/icons/icon-192.png`, `icon-512.png`,
  `icon-maskable-512.png`, `app/apple-icon.png`, `app/favicon.ico`, and
  `app/icon.svg` — all derived from the ngopi cup mark.
- Vercel Web Analytics is wired in (`@vercel/analytics` + `<Analytics />` in
  the root layout) — anonymous page-view counts only; nothing from your journal
  leaves the device. Enable it from the Vercel project's **Analytics** tab.
- Known limit: browser notification permission must be granted by the user;
  alerts only fire while the app is open (true push needs a backend).

## Commands

- `npm install`
- `npm run dev` — http://localhost:3000
- `npx tsc --noEmit`
- `npm run build`

## Structure

- `app/page.tsx` — Home.
- `app/journal|beans|cafe|brew|gear|budget|wrap|settings/page.tsx` — feature screens.
- `app/recipes/page.tsx` — recipe library (built-ins + saved, hide/restore).
- `app/recipes/new/page.tsx` — create a recipe (standard or experimental steps).
- `app/recipes/calculator/page.tsx` — legacy redirect to `/brew`.
- `app/guide/page.tsx` — static brew/tasting guides + about/FAQ.
- `components/DataProvider.tsx` — loads/saves IndexedDB; announces budget
  thresholds; exposes `storageError`.
- `lib/db.ts` — dependency-free IndexedDB wrapper (`ngopi`: `entries`, `recipes`, `kv`).
- `lib/data/types.ts`, `lib/data/selectors.ts` — entry model + derived views.
- `lib/notifications.ts` — budget threshold browser notifications (deduped per period).
- `lib/recipes.ts` — recipe import validation, legacy migration, pending-load handoff.
- `lib/site.ts` — canonical site URL for share cards.
- `lib/wrapCard.ts` + `components/WrapShareModal.tsx` — Wrap share card.
- `lib/recipeCard.ts` + `components/ShareRecipeModal.tsx` — recipe share card.
- `components/AppFooter.tsx` — shared footer across all pages (name meaning + GitHub repo link).
- `lib/image.ts` — thumbnail compression for photos.
- `lib/themes.ts`, `components/ThemeProvider.tsx` — shared theme system.
- `fixtures/` — demo journey used by "Load sample journey".

## Deferred (intentionally not in this build)

- Map view for cafés (locations are free-text city/area).
- Full-size photo storage (thumbnails only, stored as compressed data URLs).
- Espresso/moka guided calculator (recorded as method-specific brew entries).
- Cloud sync / login (local-first by design).
- True push notifications while the app is closed.
