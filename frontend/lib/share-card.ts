import { apiUrl } from "@/lib/api/client";
import type { Design } from "@/lib/design";
import { gradeOf } from "@/lib/session-result";

/** The picture of a finished session, 1080 × 1350, drawn on the device in the style of the design. */

export type ShareCard = {
  design: Design;
  nickname: string;
  avatarUrl: string | null;
  rankIndex: number;
  rankLabel: string;
  right: number;
  total: number;
  /** "words right" */
  rightLabel: string;
  /** "Vocabulary quiz" */
  section: string;
  /** "12 days in a row"; empty: left out. */
  streakLabel: string;
  date: string;
};

const W = 1080;
const H = 1350;
const KAI = '"Kaiti SC", "STKaiti", "KaiTi", "Noto Serif SC", "Noto Sans CJK SC", "Songti SC", serif';

type Style = { heading: string; body: string; ink: string; muted: string; accent: string; panel: string; panelInk: string; panelMuted: string; line: string };
type Ctx = CanvasRenderingContext2D;

function stylesOf(design: Design): Style {
  const inter = getComputedStyle(document.documentElement).getPropertyValue("--font-inter").trim() || "Inter";
  const sans = `${inter}, system-ui, sans-serif`;
  switch (design) {
    case "porcelain":
      return { heading: '"Alegreya Variable", serif', body: `"Alegreya Sans", ${sans}`, ink: "#ffffff", muted: "#c3d5f6", accent: "#1f47a8", panel: "#fbfdff", panelInk: "#1a3a8f", panelMuted: "#5570ad", line: "#1f47a8" };
    case "pixel":
      return { heading: `"Jersey 10", ${sans}`, body: `"Jersey 10", ${sans}`, ink: "#1b1838", muted: "#34325f", accent: "#3f35c9", panel: "#ffffff", panelInk: "#1b1838", panelMuted: "#4a4a73", line: "#1b1838" };
    case "lanterns":
      return { heading: `Philosopher, ${sans}`, body: sans, ink: "#fff3dc", muted: "#d9bfe0", accent: "#ffb35c", panel: "rgba(38,22,76,.86)", panelInk: "#fff3dc", panelMuted: "#cdb6dd", line: "rgba(255,179,92,.6)" };
    default:
      return { heading: sans, body: sans, ink: "#231b16", muted: "#74675c", accent: "#bb2a1c", panel: "#ffffff", panelInk: "#231b16", panelMuted: "#74675c", line: "#e4d9cb" };
  }
}

function picture(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = src;
  });
}

/** The photo comes from the API: fetched, so that the canvas can still be saved. */
async function photo(path: string): Promise<HTMLImageElement> {
  const response = await fetch(apiUrl(path), { cache: "reload" });
  if (!response.ok) throw new Error("no photo");
  const url = URL.createObjectURL(await response.blob());
  try {
    return await picture(url);
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** A pattern of public/designs, in one colour. */
async function tile(name: string, width: number, height: number, color: string): Promise<HTMLCanvasElement> {
  const image = await picture(`/designs/${name}.svg`);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const c = canvas.getContext("2d")!;
  c.drawImage(image, 0, 0, width, height);
  c.globalCompositeOperation = "source-in";
  c.fillStyle = color;
  c.fillRect(0, 0, width, height);
  return canvas;
}

function round(c: Ctx, x: number, y: number, w: number, h: number, r: number) {
  c.beginPath();
  c.roundRect(x, y, w, h, r);
}

function vertical(c: Ctx, stops: [number, string][]) {
  const paint = c.createLinearGradient(0, 0, 0, H);
  for (const [at, color] of stops) paint.addColorStop(at, color);
  c.fillStyle = paint;
  c.fillRect(0, 0, W, H);
}

const PANEL = { x: 90, y: 625, w: 900, h: 420 };

async function scenery(c: Ctx, design: Design, style: Style) {
  if (design === "porcelain") {
    vertical(c, [[0, "#1d3f9c"], [1, "#122a70"]]);
    const sea = await tile("sea", 120, 180, "#ffffff");
    c.globalAlpha = 0.16;
    for (let x = 0; x < W; x += 120) c.drawImage(sea, x, H - 180);
    c.globalAlpha = 0.85;
    const rim = await tile("meander", 72, 36, "#ffffff");
    for (let x = 0; x < W; x += 72) {
      c.drawImage(rim, x, 28);
      c.drawImage(rim, x, H - 64);
    }
    c.globalAlpha = 1;
  } else if (design === "pixel") {
    c.fillStyle = "#cfe8ff";
    c.fillRect(0, 0, W, H);
    c.imageSmoothingEnabled = false;
    c.drawImage(await picture("/designs/clouds.svg"), -60, 110, 1280, 280);
    c.fillStyle = "#7fbf7a";
    c.fillRect(0, H - 170, W, 170);
    c.drawImage(await picture("/designs/wall-day.svg"), 0, H - 330, 1120, 184);
    c.imageSmoothingEnabled = true;
    c.fillStyle = "rgba(27,24,56,.86)";
    c.fillRect(0, H - 104, W, 104);
  } else if (design === "lanterns") {
    const { drawLantern } = await import("@/components/design/lantern-scene");
    vertical(c, [[0, "#0d0a26"], [0.45, "#1b1240"], [0.78, "#3a1a52"], [1, "#6d2a55"]]);
    const moon = c.createRadialGradient(900, 210, 40, 900, 210, 420);
    moon.addColorStop(0, "rgba(255,226,178,.5)");
    moon.addColorStop(1, "rgba(255,226,178,0)");
    c.fillStyle = moon;
    c.fillRect(0, 0, W, 700);
    const fly = (x: number, y: number, size: number, wish: string | null, alpha = 1) => {
      const image = drawLantern(size, wish, true, 2);
      c.globalAlpha = alpha;
      c.drawImage(image, x - image.width / 4, y - image.height / 4, image.width / 2, image.height / 2);
      c.globalAlpha = 1;
    };
    for (const [x, y, size, alpha] of [[70, 520, 40, 0.8], [250, 150, 34, 0.6], [820, 560, 46, 0.8], [1010, 480, 30, 0.6], [700, 130, 26, 0.5]] as const) fly(x, y, size, null, alpha);
    fly(150, 330, 118, "学");
    fly(945, 300, 96, "好");
    fly(120, 1180, 74, "福");
    fly(960, 1170, 88, "梦");
  } else {
    c.fillStyle = "#fbf6ee";
    c.fillRect(0, 0, W, H);
    // Ink wash, then the character for study, very large and very pale.
    c.fillStyle = "rgba(187,42,28,.055)";
    c.font = `1180px ${KAI}`;
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText("学", W / 2, 640);
    c.fillStyle = style.accent;
    c.fillRect(0, 0, W, 16);
    c.fillRect(0, H - 16, W, 16);
  }
}

function panel(c: Ctx, design: Design, style: Style) {
  const { x, y, w, h } = PANEL;
  c.save();
  if (design === "pixel") {
    c.fillStyle = "rgba(27,24,56,.22)";
    c.fillRect(x, y + 22, w, h);
    c.fillStyle = style.line;
    c.fillRect(x - 10, y, w + 20, h);
    c.fillRect(x, y - 10, w, h + 20);
    c.fillStyle = style.panel;
    c.fillRect(x, y, w, h);
    c.restore();
    return;
  }
  c.shadowColor = design === "lanterns" ? "rgba(255,150,70,.45)" : "rgba(30,15,10,.2)";
  c.shadowBlur = 60;
  c.shadowOffsetY = design === "lanterns" ? 0 : 24;
  c.fillStyle = style.panel;
  round(c, x, y, w, h, 44);
  c.fill();
  c.restore();
  c.strokeStyle = style.line;
  c.lineWidth = 3;
  round(c, x, y, w, h, 44);
  c.stroke();
  if (design === "porcelain") {
    round(c, x + 16, y + 16, w - 32, h - 32, 32);
    c.stroke();
  }
}

function flame(c: Ctx, x: number, y: number, size: number) {
  const s = size / 100;
  const tongue = (scale: number, color: string) => {
    c.save();
    c.translate(x, y + size * 0.42);
    c.scale(s * scale, s * scale);
    c.beginPath();
    c.moveTo(0, 0);
    c.bezierCurveTo(-46, 0, -46, -42, -20, -64);
    c.bezierCurveTo(-18, -50, -10, -46, -6, -52);
    c.bezierCurveTo(4, -68, -6, -84, -2, -98);
    c.bezierCurveTo(26, -82, 46, -48, 38, -24);
    c.bezierCurveTo(34, -8, 18, 0, 0, 0);
    c.fillStyle = color;
    c.fill();
    c.restore();
  };
  tongue(1, "#f0602b");
  tongue(0.56, "#ffc23d");
}

/** The largest size, up to `size`, at which the text fits. */
function fit(c: Ctx, text: string, x: number, y: number, room: number, size: number, font: (size: number) => string) {
  let s = size;
  c.font = font(s);
  while (s > 20 && c.measureText(text).width > room) c.font = font(--s);
  c.fillText(text, x, y);
}

export async function drawShareCard(card: ShareCard): Promise<Blob> {
  const { design } = card;
  const style = stylesOf(design);
  const bold = design === "pixel" ? 400 : 700;
  const heading = (size: number) => `${bold} ${size}px ${style.heading}`;
  const body = (size: number, weight = 500) => `${design === "pixel" ? 400 : weight} ${size}px ${style.body}`;
  await Promise.all([document.fonts?.load(heading(80)), document.fonts?.load(body(40))]).catch(() => undefined);

  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const c = canvas.getContext("2d");
  if (!c) throw new Error("no canvas");
  await scenery(c, design, style);
  c.textBaseline = "alphabetic";

  // The site and the day.
  const top = design === "porcelain" ? 142 : 118;
  c.textAlign = "left";
  c.fillStyle = style.ink;
  c.font = heading(design === "pixel" ? 58 : 44);
  c.fillText("HSK Trainer", 90, top);
  c.textAlign = "right";
  c.fillStyle = style.muted;
  c.font = body(design === "pixel" ? 44 : 34);
  c.fillText(card.date, W - 90, top);

  // The learner.
  const [ax, ay, ar] = [W / 2, 330, 118];
  const badge = await picture(`/ranks/rank-${Math.min(12, Math.max(1, card.rankIndex))}.svg`);
  const face = card.avatarUrl ? await photo(card.avatarUrl).catch(() => null) : null;
  if (face) {
    c.save();
    c.beginPath();
    if (design === "pixel") c.rect(ax - ar, ay - ar, ar * 2, ar * 2);
    else c.arc(ax, ay, ar, 0, 7);
    c.clip();
    c.drawImage(face, ax - ar, ay - ar, ar * 2, ar * 2);
    c.restore();
    c.strokeStyle = design === "simple" ? style.accent : design === "pixel" ? style.line : "#ffffff";
    c.lineWidth = 9;
    c.beginPath();
    if (design === "pixel") c.rect(ax - ar, ay - ar, ar * 2, ar * 2);
    else c.arc(ax, ay, ar, 0, 7);
    c.stroke();
    c.drawImage(badge, ax + ar * 0.36, ay + ar * 0.3, 104, 104);
  } else c.drawImage(badge, ax - ar * 1.1, ay - ar * 1.1, ar * 2.2, ar * 2.2);
  c.textAlign = "center";
  c.fillStyle = style.ink;
  fit(c, card.nickname, W / 2, 528, 820, design === "pixel" ? 78 : 62, heading);
  c.fillStyle = style.muted;
  c.font = body(design === "pixel" ? 46 : 36);
  c.fillText(card.rankLabel, W / 2, 582);

  // The session.
  panel(c, design, style);
  c.fillStyle = style.panelInk;
  const score = `${card.right}/${card.total}`;
  fit(c, score, W / 2, 855, 620, design === "pixel" ? 290 : 220, heading);
  c.font = body(design === "pixel" ? 62 : 50, 700);
  c.fillText(card.rightLabel, W / 2, 938);
  c.fillStyle = style.panelMuted;
  c.font = body(design === "pixel" ? 46 : 36);
  c.fillText(card.section, W / 2, 994);

  // Its seal, over the corner of the panel.
  const grade = gradeOf(card.right, card.total);
  c.save();
  c.translate(PANEL.x + PANEL.w - 62, PANEL.y + 34);
  if (design !== "pixel") c.rotate(0.13);
  c.fillStyle = design === "pixel" ? "#1b1838" : "#bb2a1c";
  if (design === "pixel") {
    c.fillRect(-82, -82, 164, 164);
    c.fillStyle = "#ffd23f";
    c.fillRect(-72, -72, 144, 144);
    c.fillStyle = "#1b1838";
  } else {
    round(c, -80, -80, 160, 160, 22);
    c.fill();
    c.strokeStyle = "rgba(255,246,234,.85)";
    c.lineWidth = 4;
    round(c, -70, -70, 140, 140, 15);
    c.stroke();
    c.fillStyle = "#fff6ea";
  }
  c.font = `${design === "pixel" ? 700 : 400} 60px ${design === "pixel" ? '"Noto Sans SC", "Noto Sans CJK SC", "PingFang SC", sans-serif' : KAI}`;
  c.textBaseline = "middle";
  [...grade.hanzi].forEach((char, i) => c.fillText(char, 0, i === 0 ? -29 : 33));
  c.restore();
  c.textBaseline = "alphabetic";

  if (card.streakLabel) {
    c.font = body(design === "pixel" ? 66 : 50, 700);
    const width = c.measureText(card.streakLabel).width;
    const left = W / 2 - (width + 84) / 2;
    if (design === "pixel") {
      // On a sign, in front of the wall.
      c.fillStyle = style.line;
      c.fillRect(left - 40, 1086, width + 164, 104);
      c.fillStyle = "#ffe48a";
      c.fillRect(left - 32, 1094, width + 148, 88);
    }
    c.fillStyle = style.ink;
    c.textAlign = "left";
    c.fillText(card.streakLabel, left + 84, 1156);
    flame(c, left + 32, 1138, 74);
  }
  c.textAlign = "center";
  c.fillStyle = design === "pixel" ? "#ffffff" : design === "simple" ? style.accent : style.ink;
  c.font = body(design === "pixel" ? 54 : 40, 700);
  c.fillText("hsktrainer.com", W / 2, design === "porcelain" ? H - 98 : design === "pixel" ? H - 34 : H - 66);

  return new Promise((resolve, reject) => canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("no picture"))), "image/png"));
}
