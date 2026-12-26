import { escapeXml } from "./sanitize";
import { LEDGE_Y, type LedgeId, SVG_CENTER_X, SVG_WIDTH, type ThemePalette } from "./types";

/**
 * Renders the sitting ledge behind the character so legs dangle cleanly in front.
 * Top surface is always aligned at y = 168 inside viewBox 0 0 240 240.
 */
export function renderLedge(ledge: LedgeId, palette: ThemePalette): string {
  if (ledge === "none") {
    return "";
  }

  if (ledge === "line") {
    return `
    <g class="ledge-layer">
      <line x1="22" y1="${LEDGE_Y}" x2="${SVG_WIDTH - 22}" y2="${LEDGE_Y}" stroke="${palette.ledgeLine}" stroke-width="2.6" stroke-linecap="round" />
    </g>`;
  }

  // "shelf" — warm flat-vector floating shelf with top surface right at y=168
  return `
    <g class="ledge-layer">
      <!-- Wall brackets -->
      <path d="M46 ${LEDGE_Y + 9} L46 ${LEDGE_Y + 23} L53 ${LEDGE_Y + 23} L60 ${LEDGE_Y + 9} Z" fill="${palette.shelfBracket}" stroke="${palette.outline}" stroke-width="2" stroke-linejoin="round" />
      <path d="M${SVG_WIDTH - 46} ${LEDGE_Y + 9} L${SVG_WIDTH - 46} ${LEDGE_Y + 23} L${SVG_WIDTH - 53} ${LEDGE_Y + 23} L${SVG_WIDTH - 60} ${LEDGE_Y + 9} Z" fill="${palette.shelfBracket}" stroke="${palette.outline}" stroke-width="2" stroke-linejoin="round" />
      <!-- Subtle plank drop shadow -->
      <rect x="28" y="${LEDGE_Y + 9}" width="${SVG_WIDTH - 56}" height="3.5" rx="1.75" fill="${palette.shelfShadow}" />
      <!-- Front face of shelf -->
      <rect x="26" y="${LEDGE_Y + 2}" width="${SVG_WIDTH - 52}" height="8.5" rx="2.5" fill="${palette.shelfFront}" stroke="${palette.outline}" stroke-width="2" stroke-linejoin="round" />
      <!-- Top lip bevel anchored at y=168 -->
      <rect x="23" y="${LEDGE_Y - 1.5}" width="${SVG_WIDTH - 46}" height="4.8" rx="2.4" fill="${palette.shelfTop}" stroke="${palette.outline}" stroke-width="2" stroke-linejoin="round" />
      <!-- Subtle wood-grain accent strokes -->
      <line x1="38" y1="${LEDGE_Y + 6.4}" x2="66" y2="${LEDGE_Y + 6.4}" stroke="${palette.shelfSide}" stroke-width="1.2" stroke-linecap="round" opacity="0.58" />
      <line x1="${SVG_WIDTH - 72}" y1="${LEDGE_Y + 6.4}" x2="${SVG_WIDTH - 40}" y2="${LEDGE_Y + 6.4}" stroke="${palette.shelfSide}" stroke-width="1.2" stroke-linecap="round" opacity="0.58" />
    </g>`;
}

/**
 * Renders an optional theme-aware speech bubble neatly above the character's head.
 * Fits a full 24-character message comfortably inside viewBox 0 0 240 240 without clipping.
 * Text is strictly XML-escaped with zero external font dependencies.
 */
export function renderSpeechBubble(text: string, palette: ThemePalette): string {
  if (!text) {
    return "";
  }

  const escaped = escapeXml(text);
  // Conservative glyph-width sizing so even 24 wide chars ("WWWW...") fit safely inside x=10..230
  const charCount = Array.from(text).length;
  const width = Math.max(66, Math.min(220, Math.round(charCount * 7.8 + 28)));
  const height = 26;
  const x = Math.round(SVG_CENTER_X - width / 2);
  const y = 4.5;
  const radius = 11.5;
  const tailBaseY = y + height;

  return `
    <g class="speech-bubble">
      <!-- Bubble tail pointing neatly to the center of the chibi's head -->
      <path d="M${SVG_CENTER_X - 5.2} ${tailBaseY - 1.5} L${SVG_CENTER_X} ${tailBaseY + 5.8} L${SVG_CENTER_X + 5.2} ${tailBaseY - 1.5} Z" fill="${palette.bubbleFill}" stroke="${palette.bubbleStroke}" stroke-width="2" stroke-linejoin="round" />
      <!-- Main rounded pill body -->
      <rect x="${x}" y="${y}" width="${width}" height="${height}" rx="${radius}" ry="${radius}" fill="${palette.bubbleFill}" stroke="${palette.bubbleStroke}" stroke-width="2" />
      <!-- Seam mask where tail meets pill -->
      <rect x="${SVG_CENTER_X - 6.2}" y="${tailBaseY - 3}" width="12.4" height="2.8" fill="${palette.bubbleFill}" />
      <!-- Escaped message text -->
      <text
        x="${SVG_CENTER_X}"
        y="${y + 17.1}"
        text-anchor="middle"
        font-family="ui-rounded, 'Segoe UI', -apple-system, BlinkMacSystemFont, Helvetica, Arial, sans-serif"
        font-size="11.5"
        font-weight="700"
        letter-spacing="0.1"
        fill="${palette.bubbleText}"
      >${escaped}</text>
    </g>`;
}
