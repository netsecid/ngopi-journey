/** Shared Tailwind class strings for form controls (matches seduhmanual's inputs). */

export const labelClass =
  "block text-xs font-medium text-ink-muted uppercase tracking-wider mb-1.5";

export const inputClass =
  "w-full border border-line rounded-xl px-4 py-3 text-ink bg-surface text-base focus:outline-none focus:ring-2 focus:ring-accent focus:border-transparent transition-shadow";

export const selectClass = `${inputClass} appearance-none cursor-pointer`;

export const textareaClass = `${inputClass} resize-none`;

export const primaryButtonClass =
  "w-full py-3 bg-accent text-on-accent rounded-xl text-sm font-semibold hover:bg-accent-strong transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed";

export const secondaryButtonClass =
  "px-4 py-3 border border-line rounded-xl text-sm font-medium text-ink-muted hover:bg-line-soft/40 transition-colors cursor-pointer";

export const chipClass = (active: boolean) =>
  `px-3 py-1.5 rounded-full text-xs font-medium border transition-colors cursor-pointer ${
    active
      ? "bg-accent text-on-accent border-accent"
      : "bg-surface text-ink-muted border-line hover:border-accent hover:text-accent"
  }`;
