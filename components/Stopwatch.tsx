"use client";

import { useEffect, useRef, useState } from "react";
import { formatSeconds } from "@/lib/format";

/**
 * Simple count-up stopwatch for methods without a step plan (espresso shot,
 * moka pot, French press, AeroPress).
 */
export default function Stopwatch({
  onFinish,
  targetSeconds,
}: {
  onFinish: (elapsed: number) => void;
  targetSeconds?: number;
}) {
  const [elapsed, setElapsed] = useState(0);
  const [running, setRunning] = useState(true);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (!running) return;
    intervalRef.current = setInterval(() => {
      setElapsed((value) => value + 1);
    }, 1000);
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [running]);

  return (
    <div className="space-y-6 text-center">
      <div>
        <p className="font-display text-6xl font-bold tabular-nums text-ink">
          {formatSeconds(elapsed)}
        </p>
        {targetSeconds && (
          <p className="mt-1 text-xs text-ink-subtle">
            target ~{formatSeconds(targetSeconds)}
          </p>
        )}
      </div>

      <div className="flex gap-3">
        <button
          type="button"
          onClick={() => setRunning((value) => !value)}
          className="flex-1 cursor-pointer rounded-2xl bg-ink py-3.5 text-sm font-semibold text-on-ink transition-colors"
        >
          {running ? "Pause" : "Resume"}
        </button>
        <button
          type="button"
          onClick={() => onFinish(elapsed)}
          className="flex-1 cursor-pointer rounded-2xl bg-accent py-3.5 text-sm font-semibold text-on-accent transition-colors hover:bg-accent-strong"
        >
          Finish
        </button>
      </div>
    </div>
  );
}
