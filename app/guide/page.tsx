"use client";

import AppFooter from "@/components/AppFooter";
import AppHeader from "@/components/AppHeader";

function Mark({ children }: { children: React.ReactNode }) {
  return (
    <mark className="rounded bg-highlight-soft px-1 text-ink">{children}</mark>
  );
}

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="space-y-3 rounded-3xl border border-line bg-surface p-5">
      <h2 className="font-display text-base font-semibold text-ink">
        {title}
      </h2>
      <div className="space-y-3 text-sm leading-relaxed text-ink-muted">
        {children}
      </div>
    </section>
  );
}

function Sub({ children }: { children: React.ReactNode }) {
  return <h3 className="pt-1 font-display text-sm font-semibold text-ink">{children}</h3>;
}

function List({ items }: { items: string[] }) {
  return (
    <ul className="space-y-1.5">
      {items.map((item) => (
        <li key={item} className="flex gap-2">
          <span className="mt-0.5 text-accent">·</span>
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}

export default function GuidePage() {
  return (
    <main className="mx-auto max-w-md space-y-5 px-4 py-6 pb-12">
      <AppHeader
        title="Guide"
        subtitle="brew guides & tips"
        backHref="/"
      />

      <Section title="Getting started">
        <p>
          <Mark>ngopi</Mark> is a local-first coffee journal. Everything you log
          lives in your browser — no account, nothing uploaded.
        </p>
        <List
          items={[
            "Beans — track what you buy: grams, price, where from, and how much is left.",
            "Cafe Hop — your cafe tasting journey: menu, price, location, rating.",
            "Brew — every brew you make: method, bean, recipe, and a taste review.",
            "Recipes — the pour-over calculator + timer and your saved recipes.",
            "Budget — a monthly/weekly limit that sums beans, cafés, and gear.",
            "Wrap — your monthly/yearly coffee recap, ready to share.",
          ]}
        />
        <p>
          Not sure where to start? Tap <Mark>Try the sample journey</Mark> on the
          home screen to explore with a realistic demo.
        </p>
      </Section>

      <Section title="Brewing basics">
        <Sub>Ratio</Sub>
        <p>
          A good filter-brew starting point is <Mark>1:15 to 1:17</Mark> (1 g
          coffee to 15–17 ml water). Espresso is usually <Mark>1:2</Mark> — 18 g
          in, 36 g out.
        </p>
        <Sub>Grind</Sub>
        <p>
          Too sour / weak? Go <Mark>finer</Mark>. Too bitter / astringent? Go{" "}
          <Mark>coarser</Mark>. Change one variable at a time.
        </p>
        <Sub>Water temperature</Sub>
        <p>
          Lighter, washed coffees like it hot (around <Mark>92–94°C</Mark>);
          natural and honey-processed coffees often shine cooler (
          <Mark>88–90°C</Mark>). The Recipes calculator picks this for you from
          the process type.
        </p>
        <Sub>Per method</Sub>
        <List
          items={[
            "Pour-over — bloom 2–3× the coffee weight for ~45s, then pour in stages.",
            "Espresso — aim for ~25–30s and about 1:2 in ~1:2.5 out; adjust grind to taste.",
            "Moka pot — fine-ish grind, gentle heat, pull off the stove as it sputters.",
            "French press / AeroPress — coarser grind, 2–4 min steep.",
          ]}
        />
      </Section>

      <Section title="Tasting guide">
        <p>
          After a brew, ngopi asks you to rate three qualities on a 1–5 scale:
        </p>
        <List
          items={[
            "Acidity — the brightness or “sparkle” of the cup (think citrus, not sour milk).",
            "Sweetness — how much sugar/honey/caramel you perceive.",
            "Body — the weight and texture in your mouth (thin/tea-like to full/syrupy).",
          ]}
        />
        <p>
          Combine them with flavor tags from a simple wheel —{" "}
          <Mark>Fruity &amp; Floral</Mark>, <Mark>Sweet &amp; Cocoa</Mark>, and{" "}
          <Mark>Roast &amp; Spice</Mark> — and the app will suggest how to nudge
          your next brew toward balance.
        </p>
      </Section>

      <Section title="Recipes & calculator">
        <p>
          The <Mark>Recipes</Mark> feature is a pour-over calculator and a
          step-by-step brew timer (a port of <em>seduh manual</em>). Steps are
          duration-based: each step&apos;s start time is the sum of the previous
          steps, so the timer stays accurate no matter how you reorder things.
        </p>
        <p>
          Built-in recipes from Hoffmann, Kasuya, Rao, April and others load
          pre-filled; save your own, or export/import them as JSON.
        </p>
      </Section>

      <Section title="About & FAQ">
        <Sub>Where is my data?</Sub>
        <p>
          In your browser&apos;s IndexedDB. Clear your site data and it&apos;s
          gone — so <Mark>export a backup</Mark> in Settings and keep it safe,
          or move it to another device.
        </p>
        <Sub>Why no login?</Sub>
        <p>
          Your coffee journey is personal. Local-only means it&apos;s private by
          design and works offline, with no account to manage.
        </p>
        <Sub>Do notifications work?</Sub>
        <p>
          Budget nudges appear in the app. Browser alerts work while the app is
          open; true push while closed would need a backend, which ngopi
          intentionally doesn&apos;t have.
        </p>
        <Sub>Found a bug or have an idea?</Sub>
        <p>
          ngopi is a weekend project — visit the repo on GitHub (link in the
          footer) and open an issue or a pull request.
        </p>
      </Section>

      <AppFooter />
    </main>
  );
}
