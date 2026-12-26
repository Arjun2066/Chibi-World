export type CharacterId = "coder" | "gamer" | "cozy" | "mascot";

export type ThemeId = "dark" | "light" | "transparent";

export type SpeedId = "slow" | "normal" | "fast" | "still";

export type LedgeId = "line" | "shelf" | "none";

export type VibeId = "original" | "pastel" | "warm" | "cool" | "cyber" | "mono";

export type SizeId = "sm" | "md" | "lg";

export interface ChibiColors {
  hair: string;
  outfit: string;
  shoes: string;
  skin: string;
}

export interface ChibiConfig {
  char: CharacterId;
  theme: ThemeId;
  speed: SpeedId;
  ledge: LedgeId;
  vibe: VibeId;
  size: SizeId;
  colors: ChibiColors;
  text: string;
}

export interface ThemePalette {
  id: ThemeId;
  background: string | null;
  outline: string;
  outlineHalo: string | null;
  ledgeLine: string;
  shelfTop: string;
  shelfFront: string;
  shelfSide: string;
  shelfBracket: string;
  shelfShadow: string;
  motionLine: string;
  bubbleFill: string;
  bubbleStroke: string;
  bubbleText: string;
}

export interface ColorPaletteEntry {
  name: string;
  hex: string;
}

export const SUPPORTED_CHARACTERS: readonly CharacterId[] = [
  "coder",
  "gamer",
  "cozy",
  "mascot",
] as const;

export const SUPPORTED_THEMES: readonly ThemeId[] = [
  "dark",
  "light",
  "transparent",
] as const;

export const SUPPORTED_SPEEDS: readonly SpeedId[] = [
  "slow",
  "normal",
  "fast",
  "still",
] as const;

export const SUPPORTED_LEDGES: readonly LedgeId[] = [
  "line",
  "shelf",
  "none",
] as const;

export const SUPPORTED_VIBES: readonly VibeId[] = [
  "original",
  "pastel",
  "warm",
  "cool",
  "cyber",
  "mono",
] as const;

export const SUPPORTED_SIZES: readonly SizeId[] = ["sm", "md", "lg"] as const;

export const CHARACTER_INFO: Record<
  CharacterId,
  { label: string; tagline: string; defaultText: string }
> = {
  coder: {
    label: "Coder",
    tagline: "Hoodie, cat-ear headset & coffee",
    defaultText: "coffee & code",
  },
  gamer: {
    label: "Gamer",
    tagline: "Snapback, handheld & kick",
    defaultText: "one more level!",
  },
  cozy: {
    label: "Cozy",
    tagline: "Knit sweater, glasses & tea",
    defaultText: "tea & chill",
  },
  mascot: {
    label: "Mascot",
    tagline: "Cat hoodie, boba & wagging tail",
    defaultText: "purr-fect code",
  },
};

export const VIBE_PRESETS: Record<
  VibeId,
  { label: string; swatch: string; filter: string | null }
> = {
  original: {
    label: "Original",
    swatch: "linear-gradient(135deg, #4e9468 0%, #8b5e3c 100%)",
    filter: null,
  },
  pastel: {
    label: "Pastel",
    swatch: "linear-gradient(135deg, #f5b6c8 0%, #b8d8f8 100%)",
    filter: "saturate(0.82) brightness(1.07) contrast(0.95)",
  },
  warm: {
    label: "Warm",
    swatch: "linear-gradient(135deg, #f59e0b 0%, #ef4444 100%)",
    filter: "sepia(0.24) saturate(1.22) hue-rotate(-6deg)",
  },
  cool: {
    label: "Cool",
    swatch: "linear-gradient(135deg, #38bdf8 0%, #6366f1 100%)",
    filter: "saturate(1.08) hue-rotate(18deg) brightness(1.02)",
  },
  cyber: {
    label: "Cyber",
    swatch: "linear-gradient(135deg, #ec4899 0%, #06b6d4 100%)",
    filter: "saturate(1.38) contrast(1.08) hue-rotate(-24deg)",
  },
  mono: {
    label: "Mono",
    swatch: "linear-gradient(135deg, #cbd5e1 0%, #475569 100%)",
    filter: "grayscale(1) contrast(1.06)",
  },
};

export const SIZE_DIMENSIONS: Record<SizeId, { label: string; width: number; height: number }> = {
  sm: { label: "SM", width: 180, height: 180 },
  md: { label: "MD", width: 240, height: 240 },
  lg: { label: "LG", width: 300, height: 300 },
};

export const SPEED_DURATIONS: Record<SpeedId, number> = {
  slow: 2.6,
  normal: 1.8,
  fast: 1.0,
  still: 0,
};

export const MAX_TEXT_LENGTH = 24;

export const SVG_VIEWBOX = "0 0 240 240";
export const SVG_WIDTH = 240;
export const SVG_HEIGHT = 240;
export const SVG_CENTER_X = 120;
export const LEDGE_Y = 168;

export const DEFAULT_COLORS: Record<CharacterId, ChibiColors> = {
  coder: {
    hair: "8b5e3c",
    outfit: "4e9468",
    shoes: "6b5e57",
    skin: "fdd6bd",
  },
  gamer: {
    hair: "2e3440",
    outfit: "eab308",
    shoes: "3b4252",
    skin: "fdd6bd",
  },
  cozy: {
    hair: "f2a6b8",
    outfit: "e8dccb",
    shoes: "a8988e",
    skin: "ffe6d8",
  },
  mascot: {
    hair: "b8a8d8",
    outfit: "343842",
    shoes: "e9e0e6",
    skin: "ffe6d8",
  },
};

export const DEFAULT_CONFIG: ChibiConfig = {
  char: "coder",
  theme: "dark",
  speed: "normal",
  ledge: "line",
  vibe: "original",
  size: "md",
  colors: { ...DEFAULT_COLORS.coder },
  text: "",
};

export const THEME_PALETTES: Record<ThemeId, ThemePalette> = {
  dark: {
    id: "dark",
    background: "#0d1117",
    outline: "#1f2430",
    outlineHalo: "#6e7681",
    ledgeLine: "#8b949e",
    shelfTop: "#5c687c",
    shelfFront: "#3f4859",
    shelfSide: "#2e3543",
    shelfBracket: "#2b313d",
    shelfShadow: "rgba(0, 0, 0, 0.42)",
    motionLine: "#6e7681",
    bubbleFill: "#161b22",
    bubbleStroke: "#3d4654",
    bubbleText: "#f0f6fc",
  },
  light: {
    id: "light",
    background: "#ffffff",
    outline: "#252b3b",
    outlineHalo: null,
    ledgeLine: "#2e3a4e",
    shelfTop: "#e6c7a1",
    shelfFront: "#c69e70",
    shelfSide: "#ab8356",
    shelfBracket: "#735a40",
    shelfShadow: "rgba(37, 43, 59, 0.14)",
    motionLine: "#94a0b3",
    bubbleFill: "#ffffff",
    bubbleStroke: "#2e3a4e",
    bubbleText: "#1f2430",
  },
  transparent: {
    id: "transparent",
    background: null,
    outline: "#252b3b",
    outlineHalo: "#e6edf3",
    ledgeLine: "#6e7a8d",
    shelfTop: "#d7b58c",
    shelfFront: "#b58d60",
    shelfSide: "#987248",
    shelfBracket: "#6b5744",
    shelfShadow: "rgba(15, 23, 42, 0.18)",
    motionLine: "#8a94a6",
    bubbleFill: "#ffffff",
    bubbleStroke: "#4b5563",
    bubbleText: "#1f2430",
  },
};

export const COLOR_PRESETS: Record<keyof ChibiColors, readonly ColorPaletteEntry[]> = {
  hair: [
    { name: "Chestnut", hex: "8b5e3c" },
    { name: "Espresso", hex: "3b2f2f" },
    { name: "Honey", hex: "d49b5a" },
    { name: "Sakura", hex: "e8a1b3" },
    { name: "Lavender", hex: "a99ad8" },
    { name: "Slate", hex: "5b6b82" },
  ],
  outfit: [
    { name: "Forest", hex: "4e9468" },
    { name: "Cobalt", hex: "4b7ec9" },
    { name: "Coral", hex: "df6b68" },
    { name: "Mustard", hex: "dfb048" },
    { name: "Plum", hex: "7f5d9e" },
    { name: "Charcoal", hex: "424957" },
  ],
  shoes: [
    { name: "Taupe", hex: "6b5e57" },
    { name: "Navy", hex: "3b4c6b" },
    { name: "Crimson", hex: "b84a4a" },
    { name: "Olive", hex: "5a7254" },
    { name: "Mocha", hex: "5b4337" },
    { name: "Sky", hex: "5889b0" },
  ],
  skin: [
    { name: "Porcelain", hex: "ffe6d8" },
    { name: "Peach", hex: "fdd6bd" },
    { name: "Warm Sand", hex: "f1bf98" },
    { name: "Golden", hex: "dfa474" },
    { name: "Caramel", hex: "bc7f52" },
    { name: "Deep", hex: "8c5636" },
  ],
};
