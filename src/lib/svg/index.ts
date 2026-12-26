import { buildAnimationsCss, type HipOrigins } from "./animations";
import { getCoderHipOrigins, renderCoderCharacter } from "./characters/coder";
import { getCozyHipOrigins, renderCozyCharacter } from "./characters/cozy";
import { getGamerHipOrigins, renderGamerCharacter } from "./characters/gamer";
import { getMascotHipOrigins, renderMascotCharacter } from "./characters/mascot";
import { renderLedge, renderSpeechBubble } from "./overlays";
import {
  type ChibiConfig,
  SIZE_DIMENSIONS,
  SVG_HEIGHT,
  SVG_VIEWBOX,
  SVG_WIDTH,
  THEME_PALETTES,
} from "./types";

/**
 * Generates a complete, self-contained, GitHub-README-compatible SVG string.
 * Contains zero <script>, zero external fonts, and zero external image URLs.
 * Character artwork is inlined via base64 data URIs inside <image> elements.
 */
export function renderChibiSvg(config: ChibiConfig): string {
  const palette = THEME_PALETTES[config.theme];
  const dims = SIZE_DIMENSIONS[config.size];

  let origins: HipOrigins;
  let characterMarkup: string;

  switch (config.char) {
    case "gamer":
      origins = getGamerHipOrigins();
      characterMarkup = renderGamerCharacter(config.colors, palette);
      break;
    case "cozy":
      origins = getCozyHipOrigins();
      characterMarkup = renderCozyCharacter(config.colors, palette);
      break;
    case "mascot":
      origins = getMascotHipOrigins();
      characterMarkup = renderMascotCharacter(config.colors, palette);
      break;
    case "coder":
    default:
      origins = getCoderHipOrigins();
      characterMarkup = renderCoderCharacter(config.colors, palette);
      break;
  }

  const css = buildAnimationsCss(config.char, config.speed, config.vibe, origins);
  const ledgeMarkup = renderLedge(config.ledge, palette);
  const bubbleMarkup = renderSpeechBubble(config.text, palette);

  const bgRect = palette.background
    ? `<rect x="0" y="0" width="${SVG_WIDTH}" height="${SVG_HEIGHT}" fill="${palette.background}" />`
    : "";

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="${SVG_VIEWBOX}" width="${dims.width}" height="${dims.height}" role="img" aria-label="Animated ${config.char} chibi character">
  <defs>
    <style type="text/css"><![CDATA[
${css}
    ]]></style>
  </defs>
  ${bgRect}
  ${ledgeMarkup}
  <g class="chibi-character">
    ${characterMarkup}
  </g>
  ${bubbleMarkup}
</svg>`.trim();
}
