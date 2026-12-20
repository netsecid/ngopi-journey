"use client";

import { useEffect, useRef, useState } from "react";
import Icon from "@/components/Icon";

interface DeleteButtonProps {
  onDelete: () => void;
  label?: string;
  confirmLabel?: string;
  className?: string;
}

/** Two-step destructive action: first tap arms it, second tap runs it. */
export default function DeleteButton({
  onDelete,
  label = "Delete",
  confirmLabel = "Tap again to delete",
  className = "",
}: DeleteButtonProps) {
  const [armed, setArmed] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);

  const handleClick = () => {
    if (!armed) {
      setArmed(true);
      timer.current = setTimeout(() => setArmed(false), 3000);
      return;
    }
    if (timer.current) clearTimeout(timer.current);
    setArmed(false);
    onDelete();
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-4 py-3 text-sm font-medium transition-colors cursor-pointer ${
        armed
          ? "border-accent bg-accent-soft text-accent"
          : "border-line text-ink-muted hover:bg-accent-soft hover:text-accent"
      } ${className}`}
    >
      <Icon name="trash" size={15} />
      {armed ? confirmLabel : label}
    </button>
  );
}
