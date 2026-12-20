import type { BrewInput, ExperimentalStep, SavedRecipe } from "@/lib/types";
import {
  calculateBrew,
  getBrewSteps,
  getRecommendedTemp,
} from "@/lib/calculations";
import { SITE_URL } from "@/lib/site";

export interface RecipeCardSummary {
  label: string;
  value: string;
  accent?: boolean;
}

export interface RecipeCardStep {
  name: string;
  detail: string;
  time: string;
}

export interface RecipeCardData {
  name: string;
  beanLine: string;
  tags: string[];
  summary: RecipeCardSummary[];
  steps: RecipeCardStep[];
  notes?: string;
}

function formatSeconds(total: number): string {
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

/** Derive everything the recipe share card draws from a saved recipe. */
export function buildRecipeCardData(recipe: SavedRecipe): RecipeCardData {
  const tags = [
    recipe.processType,
    recipe.grindSize,
    `1:${recipe.ratio}`,
    recipe.brewMode === "ice" ? "Ice Brew" : "Hot",
  ];
  if (recipe.coffeeWeight) tags.push(`${recipe.coffeeWeight}g`);

  const stepsSource: ExperimentalStep[] | null =
    recipe.steps ?? recipe.customSteps ?? null;

  let summary: RecipeCardSummary[];
  let steps: RecipeCardStep[];

  if (stepsSource && stepsSource.length > 0) {
    let cursor = 0;
    steps = stepsSource.map((step) => {
      const start = cursor;
      cursor += step.duration;
      return {
        name: step.name,
        detail: step.waterAmount > 0 ? `${step.waterAmount}ml` : "—",
        time: `${formatSeconds(start)}–${formatSeconds(cursor)}`,
      };
    });
    const totalWater = stepsSource.reduce(
      (sum, step) => sum + step.waterAmount,
      0
    );
    const temperature =
      recipe.temperature ?? getRecommendedTemp(recipe.processType);
    summary = [
      { label: "Total water", value: `${totalWater}ml` },
      { label: "Temperature", value: `${temperature}°C`, accent: true },
      { label: "Ratio", value: `1:${recipe.ratio}` },
      { label: "Total time", value: formatSeconds(cursor) },
    ];
  } else {
    const input: BrewInput = {
      coffeeWeight: recipe.coffeeWeight || 15,
      ratio: recipe.ratio,
      grindSize: recipe.grindSize,
      brewMode: recipe.brewMode,
      iceWeight: recipe.iceWeight ?? 60,
      processType: recipe.processType,
    };
    const result = calculateBrew(input);
    const brewSteps = getBrewSteps(result);
    steps = brewSteps.map((step) => ({
      name: step.name,
      detail: step.waterAmount > 0 ? `${step.waterAmount}ml` : "—",
      time: `${step.startSeconds}–${step.endSeconds}s`,
    }));
    summary = [
      { label: "Total water", value: `${result.totalWater}ml` },
      {
        label: "Temperature",
        value: `${result.recommendedTemp}°C`,
        accent: true,
      },
      { label: "Ratio", value: `1:${recipe.ratio}` },
      { label: "Coffee", value: `${input.coffeeWeight}g` },
    ];
  }

  const beanLine = recipe.author
    ? `${recipe.beanName} · by ${recipe.author}`
    : recipe.beanName;

  return {
    name: recipe.name,
    beanLine,
    tags,
    summary,
    steps,
    notes: recipe.notes,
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

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width <= maxWidth) {
      line = test;
    } else {
      if (line) lines.push(line);
      line = word;
      if (lines.length === maxLines) break;
    }
  }
  if (line && lines.length < maxLines) lines.push(line);
  return lines;
}

/**
 * Draws a 1080 × 1350 recipe share card using the active theme's CSS variables.
 */
export function drawRecipeCard(
  canvas: HTMLCanvasElement,
  data: RecipeCardData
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
  const surface = cssVar("--surface", "#ffffff");
  const line = cssVar("--line", "#e4e4df");

  const M = 72;
  const innerW = W - M * 2;
  const sans = '"DM Sans", system-ui, sans-serif';
  const display = '"Playfair Display", Georgia, serif';

  // Background
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Header
  ctx.textBaseline = "alphabetic";
  ctx.textAlign = "left";
  ctx.fillStyle = accent;
  ctx.font = `700 26px ${sans}`;
  ctx.fillText("NGOPI RECIPE", M, 112);

  ctx.textAlign = "right";
  ctx.fillStyle = ink;
  ctx.font = `500 24px ${sans}`;
  ctx.fillText("BREW PROFILE", W - M, 112);

  // Title
  ctx.textAlign = "left";
  ctx.fillStyle = ink;
  fitFont(ctx, data.name, innerW, 84, 700, display, 36);
  ctx.fillText(data.name, M, 206);

  // Bean line
  ctx.fillStyle = ink;
  ctx.globalAlpha = 0.68;
  fitFont(ctx, data.beanLine, innerW, 30, 500, sans, 18);
  ctx.fillText(data.beanLine, M, 252);
  ctx.globalAlpha = 1;

  // Tags
  let cursorY = 286;
  ctx.font = `600 22px ${sans}`;
  let chipX = M;
  const chipH = 46;
  for (const tag of data.tags) {
    const chipW = ctx.measureText(tag).width + 40;
    if (chipX + chipW > W - M) {
      chipX = M;
      cursorY += chipH + 12;
    }
    roundRectPath(ctx, chipX, cursorY, chipW, chipH, chipH / 2);
    ctx.fillStyle = accentSoft;
    ctx.fill();
    ctx.fillStyle = accent;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(tag, chipX + 20, cursorY + chipH / 2 + 1);
    chipX += chipW + 12;
  }
  ctx.textBaseline = "alphabetic";

  // Summary grid (2 × 2)
  const gridTop = cursorY + chipH + 30;
  const gap = 14;
  const cellW = (innerW - gap) / 2;
  const cellH = 110;
  data.summary.forEach((item, index) => {
    const col = index % 2;
    const row = Math.floor(index / 2);
    const x = M + col * (cellW + gap);
    const y = gridTop + row * (cellH + gap);
    roundRectPath(ctx, x, y, cellW, cellH, 24);
    ctx.fillStyle = surface;
    ctx.fill();
    ctx.strokeStyle = line;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.textAlign = "left";
    ctx.fillStyle = ink;
    ctx.globalAlpha = 0.55;
    ctx.font = `600 20px ${sans}`;
    ctx.fillText(item.label.toUpperCase(), x + 28, y + 42);
    ctx.globalAlpha = 1;

    ctx.fillStyle = item.accent ? accent : ink;
    fitFont(ctx, item.value, cellW - 56, 42, 700, display, 26);
    ctx.fillText(item.value, x + 28, y + 92);
  });
  const summaryBottom = gridTop + cellH * 2 + gap;

  // Steps
  let stepsTop = summaryBottom + 56;
  ctx.textAlign = "left";
  ctx.fillStyle = accent;
  ctx.font = `700 22px ${sans}`;
  ctx.fillText("BREW STEPS", M, stepsTop);
  stepsTop += 16;

  const maxRows = 6;
  const rowH = 58;
  const visibleSteps = data.steps.slice(0, maxRows);
  visibleSteps.forEach((step, index) => {
    const rowTop = stepsTop + index * rowH;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillStyle = ink;
    ctx.font = `600 28px ${sans}`;
    ctx.fillText(step.name, M, rowTop + rowH / 2);

    ctx.textAlign = "right";
    ctx.fillStyle = ink;
    ctx.globalAlpha = 0.65;
    ctx.font = `500 24px ${sans}`;
    ctx.fillText(
      `${step.detail} · ${step.time}`,
      W - M,
      rowTop + rowH / 2
    );
    ctx.globalAlpha = 1;
    ctx.textBaseline = "alphabetic";

    ctx.strokeStyle = line;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(M, rowTop + rowH);
    ctx.lineTo(W - M, rowTop + rowH);
    ctx.stroke();
  });

  let listBottom = stepsTop + visibleSteps.length * rowH;
  if (data.steps.length > maxRows) {
    ctx.textAlign = "left";
    ctx.fillStyle = accent;
    ctx.font = `600 22px ${sans}`;
    ctx.fillText(
      `+${data.steps.length - maxRows} more steps`,
      M,
      listBottom + 34
    );
    listBottom += 46;
  }

  // Notes (only when there is room)
  if (data.notes && listBottom < 1100) {
    const notesTop = listBottom + 44;
    ctx.textAlign = "left";
    ctx.fillStyle = accent;
    ctx.font = `700 22px ${sans}`;
    ctx.fillText("NOTES", M, notesTop);

    ctx.fillStyle = ink;
    ctx.globalAlpha = 0.75;
    ctx.font = `400 24px ${sans}`;
    const lines = wrapLines(ctx, data.notes, innerW, 2);
    lines.forEach((text, index) => {
      ctx.fillText(text, M, notesTop + 36 + index * 32);
    });
    ctx.globalAlpha = 1;
  }

  // Footer
  const footerLineY = H - 116;
  ctx.strokeStyle = line;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(M, footerLineY);
  ctx.lineTo(W - M, footerLineY);
  ctx.stroke();

  const footerY = H - 62;
  ctx.textAlign = "left";
  ctx.fillStyle = ink;
  ctx.globalAlpha = 0.7;
  ctx.font = `500 22px ${sans}`;
  ctx.fillText("ngopi — seduh manual recipes", M, footerY);
  ctx.globalAlpha = 1;

  ctx.textAlign = "right";
  ctx.fillStyle = accent;
  ctx.font = `600 22px ${sans}`;
  ctx.fillText(SITE_URL, W - M, footerY);
}

export function slugifyRecipeName(name: string): string {
  return (
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "recipe"
  );
}
