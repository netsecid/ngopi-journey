"use client";

/**
 * ngopi brand mark: a warm coffee cup with steam.
 * Uses theme variables so it adapts to every palette.
 */
export default function NgopiMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 64 64"
      className={className}
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <path
        d="M14 26h30v12a13 13 0 0 1-13 13h-4a13 13 0 0 1-13-13V26Z"
        fill="var(--accent)"
      />
      <path
        d="M44 30h4a7 7 0 0 1 0 14h-4.5"
        stroke="var(--ink)"
        strokeWidth={4}
        strokeLinecap="round"
      />
      <path
        d="M23 20c0-3.5 3-3.5 3-7M33 20c0-3.5 3-3.5 3-7"
        stroke="var(--ink)"
        strokeWidth={3.5}
        strokeLinecap="round"
        opacity={0.8}
      />
      <path
        d="M10 56h44"
        stroke="var(--ink)"
        strokeWidth={4}
        strokeLinecap="round"
      />
    </svg>
  );
}
