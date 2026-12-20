import type { WrapStats } from "@/lib/data/selectors";
import { formatMoney } from "@/lib/format";
import { SITE_URL } from "@/lib/site";

export interface WrapCardData {
  periodLabel: string;
  scope: "monthly" | "yearly";
  currency: string;
  totalSpent: number;
  brews: number;
  cafeVisits: number;
  beansBought: number;
  avgRating: number | null;
  topFlavors: string[];
  topMethod: string | null;
  topCity: string | null;
  topBean: string | null;
  budgetLine: string | null;
}

export function buildWrapCardData(
  stats: WrapStats,
  periodLabel: string,
  scope: "monthly" | "yearly",
  currency: string,
  budgetLine: string | null
): WrapCardData {
  return {
    periodLabel,
    scope,
    currency,
    totalSpent: stats.totalSpent,
    brews: stats.brews,
    cafeVisits: stats.cafeVisits,
    beansBought: stats.beansBought,
    avgRating: stats.avgRating,
    topFlavors: stats.topFlavors.slice(0, 4).map((f) => f.name),
    topMethod: stats.brewsByMethod[0]?.name ?? null,
    topCity: stats.cities[0]?.name ?? null,
    topBean: stats.topBean?.name ?? null,
    budgetLine,
  };
}

function cssVar(name: string, fallback: string): string {
  if (typeof window === "undefined") return fallback;
  const value = getComputedStyle(document.documentElement)
    .getPropertyValue(name)
    .trim();
  return value || fallback;
}

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function fitFont(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  baseSize: number,
  weight: number,
  family: string,
  minSize = 24
): void {
  let size = baseSize;
  ctx.font = `${weight} ${size}px ${family}`;
  while (ctx.measureText(text).width > maxWidth && size > minSize) {
    size -= 2;
    ctx.font = `${weight} ${size}px ${family}`;
  }
}

/**
 * Draws the "ngopi wrapped" share card (1080 × 1350) using the active theme's
 * CSS variables so the card matches whichever palette the user is on.
 */
export function drawWrapCard(
  canvas: HTMLCanvasElement,
  data: WrapCardData
): void {
  const W = 1080;
  const H = 1350;
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const bg = cssVar("--canvas", "#fafaf8");
  const ink = cssVar("--ink", "#171717");
  const accent = cssVar("--accent", "#a64b24");
  const accentSoft = cssVar("--accent-soft", "#f4f1ed");
  const onAccent = cssVar("--on-accent", "#ffffff");
  const line = cssVar("--line", "#e4e4df");

  const M = 72;
  const sans = '"DM Sans", system-ui, sans-serif';
  const display = '"Playfair Display", Georgia, serif';

  // Background
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Header row
  ctx.textBaseline = "alphabetic";
  ctx.textAlign = "left";
  ctx.fillStyle = accent;
  ctx.font = `700 26px ${sans}`;
  ctx.fillText("NGOPI WRAPPED", M, 112);

  ctx.textAlign = "right";
  ctx.fillStyle = ink;
  ctx.font = `500 24px ${sans}`;
  ctx.fillText(
    data.scope === "yearly" ? "YEAR IN REVIEW" : "MONTH IN REVIEW",
    W - M,
    112
  );

  // Period title
  ctx.textAlign = "left";
  ctx.fillStyle = ink;
  fitFont(ctx, data.periodLabel, W - M * 2, 84, 700, display);
  ctx.fillText(data.periodLabel, M, 218);

  // Hero block
  const blockX = M;
  const blockY = 276;
  const blockW = W - M * 2;
  const blockH = 384;
  roundRectPath(ctx, blockX, blockY, blockW, blockH, 44);
  ctx.fillStyle = ink;
  ctx.fill();

  ctx.textAlign = "left";
  ctx.fillStyle = bg;
  ctx.globalAlpha = 0.72;
  ctx.font = `600 24px ${sans}`;
  ctx.fillText("SPENT ON COFFEE", blockX + 44, blockY + 76);
  ctx.globalAlpha = 1;

  const money = formatMoney(data.totalSpent, data.currency);
  fitFont(ctx, money, blockW - 88, 94, 700, display, 40);
  ctx.fillText(money, blockX + 44, blockY + 182);

  // Stats row inside block
  const stats: { value: string; label: string }[] = [
    { value: String(data.brews), label: "BREWS" },
    { value: String(data.cafeVisits), label: "CAFES" },
    { value: String(data.beansBought), label: "BEANS" },
  ];
  const colW = (blockW - 88) / 3;
  stats.forEach((stat, index) => {
    const x = blockX + 44 + index * colW;
    ctx.textAlign = "left";
    ctx.fillStyle = bg;
    ctx.font = `700 56px ${display}`;
    ctx.fillText(stat.value, x, blockY + 302);
    ctx.globalAlpha = 0.7;
    ctx.font = `600 20px ${sans}`;
    ctx.fillText(stat.label, x, blockY + 342);
    ctx.globalAlpha = 1;
  });

  // Top flavors chips
  let cursorY = blockY + blockH + 76;
  if (data.topFlavors.length > 0) {
    ctx.textAlign = "left";
    ctx.fillStyle = accent;
    ctx.font = `700 22px ${sans}`;
    ctx.fillText("TOP FLAVORS", M, cursorY);
    cursorY += 26;

    ctx.font = `600 26px ${sans}`;
    let chipX = M;
    const chipH = 52;
    for (const flavor of data.topFlavors) {
      const textW = ctx.measureText(flavor).width;
      const chipW = textW + 44;
      if (chipX + chipW > W - M) break;
      roundRectPath(ctx, chipX, cursorY, chipW, chipH, chipH / 2);
      ctx.fillStyle = accentSoft;
      ctx.fill();
      ctx.fillStyle = accent;
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText(flavor, chipX + 22, cursorY + chipH / 2 + 1);
      chipX += chipW + 14;
    }
    ctx.textBaseline = "alphabetic";
    cursorY += chipH + 54;
  }

  // Highlight rows
  const rows: { label: string; value: string }[] = [];
  if (data.topMethod) rows.push({ label: "TOP METHOD", value: data.topMethod });
  if (data.topCity) rows.push({ label: "TOP CITY", value: data.topCity });
  if (data.topBean) rows.push({ label: "TOP BEAN", value: data.topBean });
  if (data.avgRating !== null)
    rows.push({ label: "AVG RATING", value: `${data.avgRating.toFixed(1)} / 5` });
  if (data.budgetLine) rows.push({ label: "BUDGET", value: data.budgetLine });

  const rowH = 58;
  for (const row of rows) {
    if (cursorY > 1180) break;
    ctx.textAlign = "left";
    ctx.fillStyle = ink;
    ctx.globalAlpha = 0.56;
    ctx.font = `600 20px ${sans}`;
    ctx.fillText(row.label, M, cursorY);
    ctx.globalAlpha = 1;

    ctx.textAlign = "right";
    ctx.fillStyle = ink;
    fitFont(ctx, row.value, 600, 30, 600, sans, 20);
    ctx.fillText(row.value, W - M, cursorY);
    cursorY += rowH;

    ctx.strokeStyle = line;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(M, cursorY - 30);
    ctx.lineTo(W - M, cursorY - 30);
    ctx.stroke();
  }

  // Footer
  const footerY = H - 64;
  ctx.textAlign = "left";
  ctx.fillStyle = ink;
  ctx.globalAlpha = 0.7;
  ctx.font = `500 22px ${sans}`;
  ctx.fillText("ngopi — your coffee journey", M, footerY);
  ctx.globalAlpha = 1;

  ctx.textAlign = "right";
  ctx.fillStyle = accent;
  ctx.font = `600 22px ${sans}`;
  ctx.fillText(SITE_URL, W - M, footerY);

  // Ensure the accent token is referenced (kept for future theme accents)
  void onAccent;
}

export function slugifyPeriod(label: string): string {
  return (
    label
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "wrap"
  );
}
