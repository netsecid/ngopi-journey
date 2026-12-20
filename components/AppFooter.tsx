import NgopiMark from "@/components/NgopiMark";

const REPO_URL = "https://github.com/netsecid/ngopi-journey";

/** Shared footer: the name, the backstory, and where to contribute. */
export default function AppFooter() {
  return (
    <footer className="mt-2 space-y-2.5 border-t border-line-soft pt-5 pb-2 text-center">
      <div className="flex items-center justify-center gap-1.5">
        <NgopiMark className="h-5 w-5" />
        <span className="font-display text-sm font-semibold text-ink">
          ngopi
        </span>
      </div>

      <p className="text-xs leading-relaxed text-ink-subtle">
        <span className="font-medium text-ink-muted">ngopi</span> is Bahasa
        Indonesia for &ldquo;drinking coffee.&rdquo;
      </p>

      <p className="mx-auto max-w-sm text-[11px] leading-relaxed text-ink-subtle">
        Built as a weekend project. Found an issue or want to add a feature?
        Feel free to visit the repo on{" "}
        <a
          href={REPO_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 font-medium text-accent underline decoration-accent/30 underline-offset-2 transition-colors hover:text-accent-strong hover:decoration-accent"
        >
          GitHub
          <GitHubIcon />
        </a>
      </p>
    </footer>
  );
}

function GitHubIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="12"
      height="12"
      fill="currentColor"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M12 2C6.477 2 2 6.477 2 12c0 4.418 2.865 8.166 6.839 9.489.5.092.682-.217.682-.482 0-.237-.009-.868-.013-1.703-2.782.605-3.369-1.342-3.369-1.342-.454-1.154-1.11-1.461-1.11-1.461-.908-.62.069-.608.069-.608 1.003.07 1.531 1.03 1.531 1.03.892 1.529 2.341 1.087 2.91.831.092-.647.35-1.087.636-1.337-2.22-.253-4.555-1.11-4.555-4.943 0-1.091.39-1.984 1.029-2.683-.103-.253-.446-1.27.098-2.647 0 0 .84-.268 2.75 1.026A9.578 9.578 0 0 1 12 6.836a9.59 9.59 0 0 1 2.504.337c1.909-1.294 2.748-1.026 2.748-1.026.546 1.377.202 2.394.1 2.647.64.699 1.028 1.592 1.028 2.683 0 3.841-2.337 4.687-4.565 4.935.359.309.678.919.678 1.852 0 1.336-.012 2.415-.012 2.743 0 .267.18.578.688.48C19.138 20.163 22 16.418 22 12c0-5.523-4.477-10-10-10z" />
    </svg>
  );
}
