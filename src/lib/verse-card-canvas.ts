import type { TadabburItem } from "@/services/tadabbur.service";

export type CardFormat = "story" | "post";
export type CardThemeId = "zamrud" | "malam" | "krem";

export type CardTheme = {
  id: CardThemeId;
  label: string;
  swatch: string;
  bgStart: string;
  bgMid: string;
  bgEnd: string;
  glowA: string;
  glowB: string;
  patternStroke: string;
  frameStroke: string;
  pillBg: string;
  pillStroke: string;
  pillText: string;
  arabicColor: string;
  latinColor: string;
  translationColor: string;
  mutedColor: string;
  accentColor: string;
};

export const CARD_THEMES: readonly CardTheme[] = [
  {
    id: "zamrud",
    label: "Zamrud",
    swatch: "linear-gradient(135deg,#0f7c5c,#053023)",
    bgStart: "#0f7c5c",
    bgMid: "#0a5740",
    bgEnd: "#052f22",
    glowA: "rgba(227, 189, 98, 0.28)",
    glowB: "rgba(79, 209, 165, 0.22)",
    patternStroke: "rgba(255, 255, 255, 0.065)",
    frameStroke: "rgba(241, 223, 174, 0.24)",
    pillBg: "rgba(255, 255, 255, 0.11)",
    pillStroke: "rgba(241, 223, 174, 0.28)",
    pillText: "#f1dfae",
    arabicColor: "#ffffff",
    latinColor: "rgba(241, 223, 174, 0.88)",
    translationColor: "rgba(255, 255, 255, 0.92)",
    mutedColor: "rgba(255, 255, 255, 0.68)",
    accentColor: "#f1dfae",
  },
  {
    id: "malam",
    label: "Malam",
    swatch: "linear-gradient(135deg,#124a5e,#061a24)",
    bgStart: "#124d61",
    bgMid: "#0a3040",
    bgEnd: "#051722",
    glowA: "rgba(241, 223, 174, 0.24)",
    glowB: "rgba(56, 189, 248, 0.18)",
    patternStroke: "rgba(255, 255, 255, 0.055)",
    frameStroke: "rgba(241, 223, 174, 0.22)",
    pillBg: "rgba(255, 255, 255, 0.10)",
    pillStroke: "rgba(241, 223, 174, 0.25)",
    pillText: "#f1dfae",
    arabicColor: "#ffffff",
    latinColor: "rgba(241, 223, 174, 0.86)",
    translationColor: "rgba(255, 255, 255, 0.92)",
    mutedColor: "rgba(255, 255, 255, 0.66)",
    accentColor: "#f1dfae",
  },
  {
    id: "krem",
    label: "Krem",
    swatch: "linear-gradient(135deg,#faf6ee,#e9dec7)",
    bgStart: "#fbf8f1",
    bgMid: "#f5efe1",
    bgEnd: "#ebe1cc",
    glowA: "rgba(168, 122, 34, 0.15)",
    glowB: "rgba(11, 107, 79, 0.12)",
    patternStroke: "rgba(11, 107, 79, 0.055)",
    frameStroke: "rgba(168, 122, 34, 0.30)",
    pillBg: "rgba(11, 107, 79, 0.09)",
    pillStroke: "rgba(11, 107, 79, 0.22)",
    pillText: "#0b6b4f",
    arabicColor: "#0a4c38",
    latinColor: "#8f6518",
    translationColor: "#1b2e26",
    mutedColor: "#5b6860",
    accentColor: "#a87a22",
  },
] as const;

export const CARD_DIMENSIONS: Record<
  CardFormat,
  { width: number; height: number; label: string; subtitle: string }
> = {
  story: {
    width: 1080,
    height: 1920,
    label: "Story (9:16)",
    subtitle: "IG Story & Status WA",
  },
  post: {
    width: 1080,
    height: 1350,
    label: "Post (4:5)",
    subtitle: "Feed IG & Chat WA",
  },
};

function resolveFontFamily(cssVar: string, fallback: string): string {
  if (typeof window === "undefined") return fallback;
  const value = getComputedStyle(document.documentElement)
    .getPropertyValue(cssVar)
    .trim();
  return value ? `${value}, ${fallback}` : fallback;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawIslamicPattern(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  strokeStyle: string,
) {
  const tile = 128;
  ctx.save();
  ctx.strokeStyle = strokeStyle;
  ctx.lineWidth = 1.6;
  for (let y = 0; y < height + tile; y += tile) {
    for (let x = 0; x < width + tile; x += tile) {
      const cx = x + tile / 2;
      const cy = y + tile / 2;
      const box = 48;
      ctx.strokeRect(cx - box / 2, cy - box / 2, box, box);
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(Math.PI / 4);
      ctx.strokeRect(-box / 2, -box / 2, box, box);
      ctx.restore();
      ctx.beginPath();
      ctx.arc(cx, cy, 10, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawCrescentLogo(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  color: string,
) {
  ctx.save();
  ctx.fillStyle = color;
  // Crescent via Path2D or two arcs
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0.35 * Math.PI, 1.65 * Math.PI, false);
  ctx.arc(
    cx + radius * 0.42,
    cy - radius * 0.14,
    radius * 0.82,
    1.52 * Math.PI,
    0.48 * Math.PI,
    true,
  );
  ctx.closePath();
  ctx.fill();

  // Small 4-point star
  const sx = cx + radius * 0.56;
  const sy = cy - radius * 0.44;
  const outer = radius * 0.34;
  const inner = radius * 0.12;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const angle = (Math.PI * i) / 4 - Math.PI / 2;
    const r = i % 2 === 0 ? outer : inner;
    const px = sx + Math.cos(angle) * r;
    const py = sy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let current = words[0];

  for (let i = 1; i < words.length; i++) {
    const candidate = `${current} ${words[i]}`;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      lines.push(current);
      current = words[i];
    }
  }
  lines.push(current);
  return lines;
}

function clampLines(lines: string[], maxLines: number): string[] {
  if (lines.length <= maxLines) return lines;
  const trimmed = lines.slice(0, maxLines);
  trimmed[maxLines - 1] = `${trimmed[maxLines - 1].replace(/[.,;:\s]+$/, "")}…`;
  return trimmed;
}

type MeasuredLayout = {
  arabSize: number;
  arabLineHeight: number;
  arabLines: string[];
  latinSize: number;
  latinLineHeight: number;
  latinLines: string[];
  indoSize: number;
  indoLineHeight: number;
  indoLines: string[];
  totalHeight: number;
  gapAfterArab: number;
  gapAfterLatin: number;
};

function computeTextLayout(
  ctx: CanvasRenderingContext2D,
  item: TadabburItem,
  showLatin: boolean,
  maxWidth: number,
  maxContentHeight: number,
  arabicFont: string,
  sansFont: string,
): MeasuredLayout {
  const scales = [1, 0.9, 0.82, 0.74, 0.66, 0.58, 0.5];
  const baseArab = item.teksArab.length <= 90 ? 74 : 62;
  const baseLatin = 28;
  const baseIndo = item.teksIndonesia.length <= 160 ? 34 : 30;

  let chosen: MeasuredLayout | null = null;

  for (const scale of scales) {
    const arabSize = Math.round(baseArab * scale);
    const arabLineHeight = Math.round(arabSize * 1.95);
    ctx.direction = "rtl";
    ctx.font = `400 ${arabSize}px ${arabicFont}`;
    const arabLines = wrapText(ctx, item.teksArab, maxWidth);

    const latinSize = Math.max(20, Math.round(baseLatin * scale));
    const latinLineHeight = Math.round(latinSize * 1.55);
    ctx.direction = "ltr";
    ctx.font = `italic 400 ${latinSize}px ${sansFont}`;
    const latinLines = showLatin ? wrapText(ctx, item.teksLatin, maxWidth) : [];

    const indoSize = Math.max(22, Math.round(baseIndo * scale));
    const indoLineHeight = Math.round(indoSize * 1.55);
    ctx.font = `400 ${indoSize}px ${sansFont}`;
    const indoLines = wrapText(ctx, `“${item.teksIndonesia}”`, maxWidth);

    const gapAfterArab = Math.round(44 * scale);
    const gapAfterLatin = showLatin ? Math.round(28 * scale) : 0;

    const totalHeight =
      arabLines.length * arabLineHeight +
      gapAfterArab +
      (showLatin ? latinLines.length * latinLineHeight + gapAfterLatin : 0) +
      indoLines.length * indoLineHeight;

    chosen = {
      arabSize,
      arabLineHeight,
      arabLines,
      latinSize,
      latinLineHeight,
      latinLines,
      indoSize,
      indoLineHeight,
      indoLines,
      totalHeight,
      gapAfterArab,
      gapAfterLatin,
    };

    if (totalHeight <= maxContentHeight) {
      return chosen;
    }
  }

  // Extreme edge case (very long verse such as Al-Baqarah 282): gracefully clamp lines.
  const layout = chosen!;
  const maxArabLines = Math.max(
    4,
    Math.floor((maxContentHeight * 0.48) / layout.arabLineHeight),
  );
  const maxLatinLines = showLatin
    ? Math.max(
        2,
        Math.floor((maxContentHeight * 0.18) / layout.latinLineHeight),
      )
    : 0;
  const maxIndoLines = Math.max(
    4,
    Math.floor((maxContentHeight * 0.32) / layout.indoLineHeight),
  );

  const arabLines = clampLines(layout.arabLines, maxArabLines);
  const latinLines = showLatin
    ? clampLines(layout.latinLines, maxLatinLines)
    : [];
  const indoLines = clampLines(layout.indoLines, maxIndoLines);

  const totalHeight =
    arabLines.length * layout.arabLineHeight +
    layout.gapAfterArab +
    (showLatin
      ? latinLines.length * layout.latinLineHeight + layout.gapAfterLatin
      : 0) +
    indoLines.length * layout.indoLineHeight;

  return {
    ...layout,
    arabLines,
    latinLines,
    indoLines,
    totalHeight,
  };
}

export async function renderVerseCardToCanvas(
  canvas: HTMLCanvasElement,
  {
    item,
    format,
    themeId,
    showLatin,
  }: {
    item: TadabburItem;
    format: CardFormat;
    themeId: CardThemeId;
    showLatin: boolean;
  },
): Promise<void> {
  if (typeof document !== "undefined" && document.fonts) {
    await document.fonts.ready;
  }

  const { width, height } = CARD_DIMENSIONS[format];
  const theme = CARD_THEMES.find((t) => t.id === themeId) ?? CARD_THEMES[0];
  const arabicFont = resolveFontFamily("--font-amiri", '"Amiri", serif');
  const sansFont = resolveFontFamily(
    "--font-jakarta",
    "system-ui, -apple-system, sans-serif",
  );

  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  // 1. Background gradient
  const bg = ctx.createLinearGradient(0, 0, width, height);
  bg.addColorStop(0, theme.bgStart);
  bg.addColorStop(0.55, theme.bgMid);
  bg.addColorStop(1, theme.bgEnd);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // 2. Ambient radial glows
  const glow1 = ctx.createRadialGradient(
    width * 0.85,
    height * 0.14,
    20,
    width * 0.85,
    height * 0.14,
    width * 0.65,
  );
  glow1.addColorStop(0, theme.glowA);
  glow1.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = glow1;
  ctx.fillRect(0, 0, width, height);

  const glow2 = ctx.createRadialGradient(
    width * 0.12,
    height * 0.88,
    20,
    width * 0.12,
    height * 0.88,
    width * 0.68,
  );
  glow2.addColorStop(0, theme.glowB);
  glow2.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = glow2;
  ctx.fillRect(0, 0, width, height);

  // 3. Subtle Islamic geometric lattice
  drawIslamicPattern(ctx, width, height, theme.patternStroke);

  // 4. Ornamental inner frame
  const margin = format === "story" ? 64 : 56;
  ctx.save();
  drawRoundedRect(
    ctx,
    margin,
    margin,
    width - margin * 2,
    height - margin * 2,
    44,
  );
  ctx.strokeStyle = theme.frameStroke;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.restore();

  // 5. Top Surah pill badge
  const topAreaY = format === "story" ? 190 : 148;
  const badgeText = `QS. ${item.surahNama} : ${item.ayat}  ·  ${item.surahArti}`;
  ctx.save();
  ctx.direction = "ltr";
  ctx.font = `600 26px ${sansFont}`;
  const badgeTextWidth = ctx.measureText(badgeText).width;
  const pillW = Math.min(width - margin * 2 - 80, badgeTextWidth + 68);
  const pillH = 62;
  const pillX = (width - pillW) / 2;
  const pillY = topAreaY - pillH / 2;

  drawRoundedRect(ctx, pillX, pillY, pillW, pillH, 31);
  ctx.fillStyle = theme.pillBg;
  ctx.fill();
  ctx.strokeStyle = theme.pillStroke;
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = theme.pillText;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(badgeText, width / 2, topAreaY + 1, pillW - 36);
  ctx.restore();

  // 6. Centered Verse Arabic + Latin + Indonesian translation
  const bottomFooterY = format === "story" ? height - 180 : height - 146;
  const contentTop = topAreaY + 86;
  const contentBottom = bottomFooterY - 120;
  const availableHeight = contentBottom - contentTop;
  const maxTextWidth = width - margin * 2 - 140;

  const layout = computeTextLayout(
    ctx,
    item,
    showLatin,
    maxTextWidth,
    availableHeight,
    arabicFont,
    sansFont,
  );

  let cursorY =
    contentTop + Math.max(0, (availableHeight - layout.totalHeight) / 2);

  // Draw Arabic (RTL)
  ctx.save();
  ctx.direction = "rtl";
  ctx.font = `400 ${layout.arabSize}px ${arabicFont}`;
  ctx.fillStyle = theme.arabicColor;
  ctx.textAlign = "center";
  ctx.textBaseline = "top";
  for (const line of layout.arabLines) {
    ctx.fillText(line, width / 2, cursorY);
    cursorY += layout.arabLineHeight;
  }
  ctx.restore();

  cursorY += layout.gapAfterArab;

  // Draw optional Latin
  if (showLatin && layout.latinLines.length > 0) {
    ctx.save();
    ctx.direction = "ltr";
    ctx.font = `italic 400 ${layout.latinSize}px ${sansFont}`;
    ctx.fillStyle = theme.latinColor;
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    for (const line of layout.latinLines) {
      ctx.fillText(line, width / 2, cursorY);
      cursorY += layout.latinLineHeight;
    }
    ctx.restore();
    cursorY += layout.gapAfterLatin;
  }

  // Draw Indonesian translation
  ctx.save();
  ctx.direction = "ltr";
  ctx.font = `400 ${layout.indoSize}px ${sansFont}`;
  ctx.fillStyle = theme.translationColor;
  ctx.textAlign = "center";
  ctx.textBaseline = "top";
  for (const line of layout.indoLines) {
    ctx.fillText(line, width / 2, cursorY);
    cursorY += layout.indoLineHeight;
  }
  ctx.restore();

  // 7. Decorative divider above footer
  const dividerY = bottomFooterY - 64;
  ctx.save();
  ctx.strokeStyle = theme.frameStroke;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(width / 2 - 150, dividerY);
  ctx.lineTo(width / 2 - 26, dividerY);
  ctx.moveTo(width / 2 + 26, dividerY);
  ctx.lineTo(width / 2 + 150, dividerY);
  ctx.stroke();

  ctx.fillStyle = theme.accentColor;
  ctx.font = `400 22px ${sansFont}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("✦", width / 2, dividerY + 1);
  ctx.restore();

  // 8. Bottom brand watermark (crescent + VonMuslim)
  ctx.save();
  ctx.direction = "ltr";
  ctx.font = `700 30px ${sansFont}`;
  const brandLabel = "VonMuslim";
  const brandW = ctx.measureText(brandLabel).width;
  const logoRadius = 15;
  const totalBrandW = logoRadius * 2 + 14 + brandW;
  const brandStartX = (width - totalBrandW) / 2;

  drawCrescentLogo(
    ctx,
    brandStartX + logoRadius,
    bottomFooterY,
    logoRadius,
    theme.accentColor,
  );

  ctx.fillStyle = theme.arabicColor;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText(
    brandLabel,
    brandStartX + logoRadius * 2 + 14,
    bottomFooterY + 1,
  );

  ctx.font = `400 22px ${sansFont}`;
  ctx.fillStyle = theme.mutedColor;
  ctx.textAlign = "center";
  ctx.fillText(
    `${item.surahArab}  ·  Ayat ${item.ayat} dari ${item.jumlahAyat}`,
    width / 2,
    bottomFooterY + 46,
  );
  ctx.restore();
}

export function canvasToPngBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error("Gagal membuat gambar kartu ayat."));
      },
      "image/png",
      1,
    );
  });
}
