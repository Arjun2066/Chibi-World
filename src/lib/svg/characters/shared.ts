import fs from "node:fs";
import path from "node:path";
import type { HipOrigins } from "../animations";
import type { CharacterId, ThemePalette } from "../types";

export interface LayerRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface CharacterAssetMeta {
  body: LayerRect;
  legLeft: LayerRect;
  legRight: LayerRect;
  tail?: LayerRect;
  pivots: {
    left: { x: number; y: number };
    right: { x: number; y: number };
    tail?: { x: number; y: number };
  };
}

export interface LoadedCharacterAssets {
  meta: CharacterAssetMeta;
  bodyUri: string;
  legLeftUri: string;
  legRightUri: string;
  tailUri?: string;
}

const assetCache = new Map<CharacterId, LoadedCharacterAssets>();

export function loadCharacterAssets(char: CharacterId): LoadedCharacterAssets {
  const existing = assetCache.get(char);
  if (existing) return existing;

  const dir = path.join(process.cwd(), "src", "assets", char);
  const meta = JSON.parse(
    fs.readFileSync(path.join(dir, "meta.json"), "utf8"),
  ) as CharacterAssetMeta;

  const toDataUri = (file: string) =>
    `data:image/png;base64,${fs.readFileSync(path.join(dir, file)).toString("base64")}`;

  const tailPath = path.join(dir, "tail.png");
  const loaded: LoadedCharacterAssets = {
    meta,
    bodyUri: toDataUri("body.png"),
    legLeftUri: toDataUri("leg-left.png"),
    legRightUri: toDataUri("leg-right.png"),
    ...(fs.existsSync(tailPath) ? { tailUri: toDataUri("tail.png") } : {}),
  };

  assetCache.set(char, loaded);
  return loaded;
}

export function getCharacterHipOrigins(char: CharacterId): HipOrigins {
  const { meta } = loadCharacterAssets(char);
  return {
    left: meta.pivots.left,
    right: meta.pivots.right,
    neck: { x: 120, y: 118 },
    ...(meta.pivots.tail ? { tail: meta.pivots.tail } : {}),
  };
}

export interface HybridRenderOptions {
  motionLeftArc?: string;
  motionRightArc?: string;
  shadowRx?: number;
  shadowCx?: number;
}

/**
 * Renders a hybrid layered chibi character using inline base64 PNG cutouts.
 * Layer order:
 *  1. Contact shadow & motion arcs
 *  2. Optional tail behind body (mascot)
 *  3. <g class="left-leg"> & <g class="right-leg">
 *  4. <g class="chibi-body"> on top so thighs hide both hip joints
 */
export function renderHybridCharacter(
  char: CharacterId,
  palette: ThemePalette,
  options: HybridRenderOptions = {},
): string {
  const { meta, bodyUri, legLeftUri, legRightUri, tailUri } = loadCharacterAssets(char);
  const { body, legLeft, legRight, tail } = meta;

  const contactShadow =
    palette.id === "dark" ? "rgba(0,0,0,0.42)" : "rgba(37,43,59,0.14)";
  const shadowCx = options.shadowCx ?? 120;
  const shadowRx = options.shadowRx ?? 28;

  const motionLeft =
    options.motionLeftArc ??
    `<path d="M90.5 186 Q86.5 193 90 199" />
     <path d="M85.8 189.5 Q83.5 193 85.8 196.5" opacity="0.58" />`;

  const motionRight =
    options.motionRightArc ??
    `<path d="M149.5 186 Q153.5 193 150 199" />
     <path d="M154.2 189.5 Q156.5 193 154.2 196.5" opacity="0.58" />`;

  const tailMarkup =
    tail && tailUri
      ? `
  <!-- Wagging tail behind body -->
  <g class="mascot-tail">
    <image
      href="${tailUri}"
      xlink:href="${tailUri}"
      x="${tail.x}"
      y="${tail.y}"
      width="${tail.width}"
      height="${tail.height}"
      preserveAspectRatio="xMidYMid meet"
    />
  </g>`
      : "";

  return `
  <!-- Subtle contact shadow resting right on the y=168 ledge -->
  <ellipse cx="${shadowCx}" cy="168.5" rx="${shadowRx}" ry="2.8" fill="${contactShadow}" />

  <!-- Subtle animated motion arcs flanking the swinging sneakers -->
  <g class="motion-lines" fill="none" stroke="${palette.motionLine}" stroke-width="1.6" stroke-linecap="round">
    <g class="motion-left">
      ${motionLeft}
    </g>
    <g class="motion-right">
      ${motionRight}
    </g>
  </g>
  ${tailMarkup}

  <!-- Dangling Left Leg (pivots smoothly behind body.png) -->
  <g class="left-leg">
    <image
      href="${legLeftUri}"
      xlink:href="${legLeftUri}"
      x="${legLeft.x}"
      y="${legLeft.y}"
      width="${legLeft.width}"
      height="${legLeft.height}"
      preserveAspectRatio="xMidYMid meet"
    />
  </g>

  <!-- Dangling Right Leg (pivots smoothly behind body.png) -->
  <g class="right-leg">
    <image
      href="${legRightUri}"
      xlink:href="${legRightUri}"
      x="${legRight.x}"
      y="${legRight.y}"
      width="${legRight.width}"
      height="${legRight.height}"
      preserveAspectRatio="xMidYMid meet"
    />
  </g>

  <!-- Upper Body sitting flush on ledge y=168, hiding both hip joints -->
  <g class="chibi-body">
    <image
      href="${bodyUri}"
      xlink:href="${bodyUri}"
      x="${body.x}"
      y="${body.y}"
      width="${body.width}"
      height="${body.height}"
      preserveAspectRatio="xMidYMid meet"
    />
  </g>
  `;
}
