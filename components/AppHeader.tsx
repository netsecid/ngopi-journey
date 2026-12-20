"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import ThemePicker from "@/components/ThemePicker";
import Icon from "@/components/Icon";

interface AppHeaderProps {
  title: string;
  subtitle?: string;
  backHref?: string;
  action?: ReactNode;
}

export default function AppHeader({
  title,
  subtitle,
  backHref = "/",
  action,
}: AppHeaderProps) {
  return (
    <header className="flex items-center gap-2">
      <Link
        href={backHref}
        aria-label="Back"
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-line text-ink-muted transition-colors hover:bg-accent-soft hover:text-accent"
      >
        <Icon name="chevron-left" size={18} />
      </Link>
      <div className="min-w-0 flex-1">
        <h1 className="font-display text-xl font-bold leading-tight text-ink truncate">
          {title}
        </h1>
        {subtitle && (
          <p className="text-xs text-ink-subtle truncate">{subtitle}</p>
        )}
      </div>
      {action}
      <ThemePicker />
    </header>
  );
}
