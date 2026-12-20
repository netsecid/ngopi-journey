"use client";

import { useEffect, useState } from "react";

/**
 * Returns the current date after mount, or null during SSR / first paint.
 * Keeps date-dependent ("this month") UI free of hydration mismatches.
 */
export function useNow(): Date | null {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
  }, []);
  return now;
}
