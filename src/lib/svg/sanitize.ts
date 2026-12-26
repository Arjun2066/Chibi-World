import {
  type CharacterId,
  type ChibiConfig,
  DEFAULT_COLORS,
  type LedgeId,
  MAX_TEXT_LENGTH,
  type SizeId,
  type SpeedId,
  SUPPORTED_CHARACTERS,
  SUPPORTED_LEDGES,
  SUPPORTED_SIZES,
  SUPPORTED_SPEEDS,
  SUPPORTED_THEMES,
  SUPPORTED_VIBES,
  type ThemeId,
  type VibeId,
} from "./types";

const HEX_REGEX = /^[0-9a-fA-F]{6}$/;

/**
 * Strictly validates a 6-character hex string without '#'.
 * Falls back to the provided default hex if invalid.
 */
export function sanitizeHex(value: string | null | undefined, fallback: string): string {
  if (typeof value !== "string") return fallback;
  const trimmed = value.trim();
  return HEX_REGEX.test(trimmed) ? trimmed.toLowerCase() : fallback;
}

/**
 * Strictly escapes XML special characters so untrusted user text
 * can never break SVG markup or inject elements/attributes.
 */
export function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

/**
 * Strips control characters and caps length for speech bubble text.
 */
export function sanitizeText(value: string | null | undefined, maxLength = MAX_TEXT_LENGTH): string {
  if (typeof value !== "string") return "";
  const cleaned = value
    .replace(/[\u0000-\u001F\u007F]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  return Array.from(cleaned).slice(0, maxLength).join("");
}

function parseEnum<T extends string>(
  value: string | null | undefined,
  allowed: readonly T[],
  fallback: T,
): T {
  if (typeof value !== "string") return fallback;
  const normalized = value.trim().toLowerCase() as T;
  return allowed.includes(normalized) ? normalized : fallback;
}

/**
 * Parses URLSearchParams into a fully validated ChibiConfig.
 */
export function parseChibiParams(params: URLSearchParams): ChibiConfig {
  const char: CharacterId = parseEnum(params.get("char"), SUPPORTED_CHARACTERS, "coder");
  const theme: ThemeId = parseEnum(params.get("theme"), SUPPORTED_THEMES, "dark");
  const speed: SpeedId = parseEnum(params.get("speed"), SUPPORTED_SPEEDS, "normal");
  const ledge: LedgeId = parseEnum(params.get("ledge"), SUPPORTED_LEDGES, "line");
  const vibe: VibeId = parseEnum(params.get("vibe"), SUPPORTED_VIBES, "original");
  const size: SizeId = parseEnum(params.get("size"), SUPPORTED_SIZES, "md");
  const defaults = DEFAULT_COLORS[char];

  return {
    char,
    theme,
    speed,
    ledge,
    vibe,
    size,
    colors: {
      hair: sanitizeHex(params.get("hair"), defaults.hair),
      outfit: sanitizeHex(params.get("outfit"), defaults.outfit),
      shoes: sanitizeHex(params.get("shoes"), defaults.shoes),
      skin: sanitizeHex(params.get("skin"), defaults.skin),
    },
    text: sanitizeText(params.get("text"), MAX_TEXT_LENGTH),
  };
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace("#", "");
  const num = Number.parseInt(clean, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  return (
    "#" +
    [clamp(r), clamp(g), clamp(b)]
      .map((n) => n.toString(16).padStart(2, "0"))
      .join("")
  );
}

/**
 * Mixes a base 6-char hex color with white (amount > 0) or a cool shadow tint (amount < 0)
 * to derive crisp cel-shaded highlights and shadows automatically.
 */
export function shadeHex(hex: string, amount: number): string {
  const [r, g, b] = hexToRgb(hex);
  if (amount >= 0) {
    return rgbToHex(
      r + (255 - r) * amount,
      g + (255 - g) * amount,
      b + (255 - b) * amount,
    );
  }
  // Cool navy-tinted shadow for richer flat-vector chibi shading
  const factor = Math.abs(amount);
  return rgbToHex(
    r * (1 - factor) + 26 * factor,
    g * (1 - factor) + 28 * factor,
    b * (1 - factor) + 46 * factor,
  );
}
