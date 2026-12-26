import type { ChibiColors, ThemePalette } from "../types";
import { getCharacterHipOrigins, renderHybridCharacter } from "./shared";

export function getCozyHipOrigins() {
  return getCharacterHipOrigins("cozy");
}

export function renderCozyCharacter(_colors: ChibiColors, palette: ThemePalette): string {
  return renderHybridCharacter("cozy", palette, {
    shadowCx: 120,
    shadowRx: 24,
    motionLeftArc: `
      <path d="M97 187 Q93.5 193.5 97 199.5" />
      <path d="M92.5 190.5 Q90.5 193.5 92.5 196.5" opacity="0.55" />
    `,
    motionRightArc: `
      <path d="M143 187 Q146.5 193.5 143 199.5" />
      <path d="M147.5 190.5 Q149.5 193.5 147.5 196.5" opacity="0.55" />
    `,
  });
}
