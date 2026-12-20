"use client";

import { useEffect, useRef, useState } from "react";
import {
  drawWrapCard,
  slugifyPeriod,
  type WrapCardData,
} from "@/lib/wrapCard";
import { SITE_URL } from "@/lib/site";
import Icon from "@/components/Icon";

interface WrapShareModalProps {
  data: WrapCardData;
  onClose: () => void;
}

export default function WrapShareModal({ data, onClose }: WrapShareModalProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [blob, setBlob] = useState<Blob | null>(null);
  const [status, setStatus] = useState<string | null>(null);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [onClose]);

  useEffect(() => {
    if (!status) return;
    const timer = setTimeout(() => setStatus(null), 5000);
    return () => clearTimeout(timer);
  }, [status]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let cancelled = false;

    const render = async () => {
      if (document.fonts) {
        await document.fonts.ready;
        await Promise.all([
          document.fonts.load('700 84px "Playfair Display"'),
          document.fonts.load('700 56px "Playfair Display"'),
          document.fonts.load('600 26px "DM Sans"'),
          document.fonts.load('500 24px "DM Sans"'),
        ]).catch(() => {});
      }
      if (cancelled) return;
      drawWrapCard(canvas, data);
      canvas.toBlob((nextBlob) => {
        if (!cancelled) setBlob(nextBlob);
      }, "image/png");
    };

    void render();
    return () => {
      cancelled = true;
    };
  }, [data]);

  const fileName = `ngopi-wrapped-${slugifyPeriod(data.periodLabel)}.png`;

  const downloadBlob = (image: Blob) => {
    const url = URL.createObjectURL(image);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = fileName;
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleDownload = () => {
    if (!blob) return;
    downloadBlob(blob);
    setStatus("Image downloaded.");
  };

  const handleShare = async () => {
    if (!blob) return;
    const file = new File([blob], fileName, { type: "image/png" });
    const shareData: ShareData = {
      files: [file],
      title: `ngopi wrapped — ${data.periodLabel}`,
      text: `My coffee journey for ${data.periodLabel}.\n${SITE_URL}`,
    };
    if (
      typeof navigator.share === "function" &&
      (typeof navigator.canShare !== "function" || navigator.canShare(shareData))
    ) {
      try {
        await navigator.share(shareData);
        setStatus("Shared!");
      } catch (error) {
        if (!(error instanceof DOMException && error.name === "AbortError")) {
          downloadBlob(blob);
          setStatus("Sharing failed — downloaded the image instead.");
        }
      }
      return;
    }
    downloadBlob(blob);
    setStatus("Sharing isn't available here — image downloaded.");
  };

  return (
    <div
      className="fixed inset-0 z-[70] flex items-end justify-center bg-black/60 p-0 backdrop-blur-[2px] sm:items-center sm:p-6"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Share your wrap"
        className="max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-t-3xl border border-line bg-surface p-4 shadow-2xl sm:rounded-3xl"
      >
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-display text-lg font-semibold text-ink">
            Share your wrap
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-ink-subtle transition-colors hover:bg-accent-soft hover:text-accent"
          >
            <Icon name="close" size={18} />
          </button>
        </div>

        <canvas
          ref={canvasRef}
          className="w-full rounded-2xl border border-line"
          aria-label="Wrap card preview"
        />

        <div className="mt-3 flex gap-2">
          <button
            type="button"
            onClick={handleDownload}
            disabled={!blob}
            className="flex-1 cursor-pointer rounded-xl bg-accent py-3 text-sm font-semibold text-on-accent transition-colors hover:bg-accent-strong disabled:opacity-40"
          >
            Download PNG
          </button>
          <button
            type="button"
            onClick={() => void handleShare()}
            disabled={!blob}
            className="flex-1 cursor-pointer rounded-xl border border-line py-3 text-sm font-semibold text-ink-muted transition-colors hover:bg-accent-soft hover:text-accent disabled:opacity-40"
          >
            Share
          </button>
        </div>
        {status && (
          <p className="mt-2 text-center text-xs text-ink-subtle">{status}</p>
        )}
      </div>
    </div>
  );
}
