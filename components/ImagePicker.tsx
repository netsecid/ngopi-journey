"use client";

import { useRef, useState } from "react";
import { compressToThumbnail } from "@/lib/image";
import Icon from "@/components/Icon";
import Thumb from "@/components/Thumb";

interface ImagePickerProps {
  value?: string;
  onChange: (value: string | undefined) => void;
  label?: string;
}

export default function ImagePicker({
  value,
  onChange,
  label = "Add thumbnail",
}: ImagePickerProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    setBusy(true);
    try {
      const thumb = await compressToThumbnail(file);
      onChange(thumb);
    } catch {
      setError("Could not process that image.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-1.5">
      <div className="flex items-center gap-3">
        <Thumb
          src={value}
          alt="Thumbnail preview"
          className="h-16 w-16 rounded-xl border border-line"
        />
        <div className="flex flex-col gap-1.5">
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={busy}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-line px-3 py-2 text-xs font-medium text-ink-muted transition-colors hover:bg-accent-soft hover:text-accent disabled:opacity-50"
          >
            <Icon name="image" size={14} />
            {busy ? "Compressing…" : value ? "Replace" : label}
          </button>
          {value && (
            <button
              type="button"
              onClick={() => onChange(undefined)}
              className="cursor-pointer text-left text-[11px] text-ink-subtle hover:text-accent"
            >
              Remove image
            </button>
          )}
        </div>
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(event) => {
            void handleFile(event.target.files?.[0]);
            event.target.value = "";
          }}
        />
      </div>
      <p className="text-[11px] text-ink-subtle">
        Stored as a small compressed thumbnail — no full-size photos.
      </p>
      {error && <p className="text-[11px] text-accent">{error}</p>}
    </div>
  );
}
