/**
 * One palette, four lights. A scene is coloured once, at midday. Morning,
 * golden hour and night are derived from it, then a scene can hand-tune any
 * colour per light. Keys listed in `lit` are warm interior light: they keep
 * (and gain) their glow after dark.
 */
export type Light = "morning" | "midday" | "golden" | "night";
export const LIGHTS: readonly Light[] = ["morning", "midday", "golden", "night"];

export type Palette = Record<string, string>;

export interface PaletteSpec {
  midday: Palette;
  /** Keys that are lamps, lit windows, screens: they stay bright at night. */
  lit?: readonly string[];
  /** Hand-tuned colours per light, applied after derivation. */
  tune?: Partial<Record<Light, Palette>>;
}

type RGB = [number, number, number];

function hexToRgb(hex: string): RGB {
  const h = hex.replace("#", "");
  const n = parseInt(h.length === 3 ? h.replace(/./g, (c) => c + c) : h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgbToHex([r, g, b]: RGB): string {
  return "#" + [r, g, b].map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, "0")).join("");
}

export function mix(a: string, b: string, t: number): string {
  const x = hexToRgb(a);
  const y = hexToRgb(b);
  return rgbToHex([x[0] + (y[0] - x[0]) * t, x[1] + (y[1] - x[1]) * t, x[2] + (y[2] - x[2]) * t]);
}

/** How each light shifts an ordinary (unlit) colour: tint towards a colour, then scale brightness. */
const SHIFT: Record<Light, { tint: string; amount: number; bright: number }> = {
  morning: { tint: "#c7d3e0", amount: 0.14, bright: 1.0 },
  midday: { tint: "#ffffff", amount: 0, bright: 1.0 },
  golden: { tint: "#f2a65a", amount: 0.24, bright: 0.96 },
  night: { tint: "#1c2236", amount: 0.72, bright: 0.85 },
};

function shift(hex: string, light: Light): string {
  const s = SHIFT[light];
  const [r, g, b] = hexToRgb(mix(hex, s.tint, s.amount));
  return rgbToHex([r * s.bright, g * s.bright, b * s.bright]);
}

/** Lit colours get a little warmer and stronger at golden hour and night. */
function glow(hex: string, light: Light): string {
  if (light === "night") return mix(hex, "#ffd08a", 0.25);
  if (light === "golden") return mix(hex, "#ffc27a", 0.12);
  return hex;
}

export function paletteFor(spec: PaletteSpec, light: Light): Palette {
  const lit = new Set(spec.lit ?? []);
  const out: Palette = {};
  for (const [k, v] of Object.entries(spec.midday)) {
    out[k] = lit.has(k) ? glow(v, light) : shift(v, light);
  }
  return { ...out, ...(spec.tune?.[light] ?? {}) };
}

/** Light derived from Indian Standard Time, whatever the visitor's own zone. */
export function lightAtIST(now = new Date()): Light {
  const minutes = (now.getUTCHours() * 60 + now.getUTCMinutes() + 330) % 1440;
  if (minutes >= 5 * 60 && minutes < 11 * 60) return "morning";
  if (minutes >= 11 * 60 && minutes < 15 * 60 + 30) return "midday";
  if (minutes >= 15 * 60 + 30 && minutes < 18 * 60 + 30) return "golden";
  return "night";
}
