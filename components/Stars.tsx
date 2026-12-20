"use client";

import Icon from "@/components/Icon";

interface StarsProps {
  value?: number;
  onChange?: (value: number) => void;
  size?: number;
}

export default function Stars({ value = 0, onChange, size = 14 }: StarsProps) {
  if (!onChange) {
    return (
      <span
        className="inline-flex items-center gap-0.5"
        aria-label={value ? `${value} out of 5 stars` : "Unrated"}
      >
        {[1, 2, 3, 4, 5].map((n) => (
          <span
            key={n}
            className={n <= Math.round(value) ? "text-accent" : "text-line"}
          >
            <Icon name="star-fill" size={size} />
          </span>
        ))}
      </span>
    );
  }

  return (
    <div className="flex items-center gap-0.5" role="group" aria-label="Rating">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          onClick={() => onChange(n === value ? 0 : n)}
          aria-label={`${n} star${n > 1 ? "s" : ""}`}
          aria-pressed={n <= value}
          className={`flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg transition-colors ${
            n <= value ? "text-accent" : "text-line hover:text-accent/60"
          }`}
        >
          <Icon name="star-fill" size={size} />
        </button>
      ))}
    </div>
  );
}
