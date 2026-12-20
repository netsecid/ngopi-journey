"use client";

import Icon, { type IconName } from "@/components/Icon";

export default function Thumb({
  src,
  alt,
  className,
  icon = "image",
}: {
  src?: string;
  alt: string;
  className?: string;
  icon?: IconName;
}) {
  if (src) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={src}
        alt={alt}
        className={`object-cover ${className ?? ""}`}
      />
    );
  }
  return (
    <span
      className={`flex items-center justify-center bg-accent-soft text-ink-subtle ${className ?? ""}`}
      aria-hidden="true"
    >
      <Icon name={icon} size={20} />
    </span>
  );
}
