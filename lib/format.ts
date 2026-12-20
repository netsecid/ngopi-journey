/** Money, date, and duration formatting helpers. */

// Fixed locales keep server and client rendering identical (no hydration drift).
const DATE_LOCALE = "en-GB";

export function formatMoney(amount: number, currency: string): string {
  try {
    return new Intl.NumberFormat(currency === "IDR" ? "id-ID" : "en-US", {
      style: "currency",
      currency,
      maximumFractionDigits: currency === "IDR" || currency === "JPY" ? 0 : 2,
    }).format(amount);
  } catch {
    return `${currency} ${amount.toLocaleString("en-US")}`;
  }
}

export function formatMoneyCompact(amount: number, currency: string): string {
  if (currency === "IDR") {
    if (amount >= 1_000_000) {
      const jt = amount / 1_000_000;
      return `Rp ${Number.isInteger(jt) ? jt : jt.toFixed(1).replace(/\.0$/, "")} jt`;
    }
    if (amount >= 1_000) return `Rp ${Math.round(amount / 1_000)} rb`;
    return `Rp ${amount}`;
  }
  return formatMoney(amount, currency);
}

export function formatDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString(DATE_LOCALE, {
    month: "short",
    day: "numeric",
  });
}

export function formatDateLong(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString(DATE_LOCALE, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function formatMonthYear(date: Date): string {
  return date.toLocaleDateString(DATE_LOCALE, {
    month: "long",
    year: "numeric",
  });
}

export function formatWeekRange(start: Date, end: Date): string {
  const last = new Date(end.getTime() - 1);
  const fmt = (d: Date) =>
    d.toLocaleDateString(DATE_LOCALE, { month: "short", day: "numeric" });
  return `${fmt(start)} – ${fmt(last)}`;
}

export function formatSeconds(total: number): string {
  const m = Math.floor(total / 60);
  const s = Math.round(total % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}

/** Local YYYY-MM-DD for a <input type="date"> default. */
export function todayDateInput(): string {
  const d = new Date();
  const offset = d.getTimezoneOffset() * 60000;
  return new Date(d.getTime() - offset).toISOString().slice(0, 10);
}

/** Extract YYYY-MM-DD from an ISO timestamp for editing. */
export function dateInputFromIso(iso: string): string {
  return iso.slice(0, 10);
}

/** Turn a date input value into a local midday ISO string. */
export function isoFromDateInput(value: string): string {
  if (!value) return new Date().toISOString();
  return `${value}T12:00:00`;
}
