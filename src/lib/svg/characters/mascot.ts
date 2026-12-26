import type { ChibiColors, ThemePalette } from "../types";
import { getCharacterHipOrigins, renderHybridCharacter } from "./shared";

export function getMascotHipOrigins() {
  return getCharacterHipOrigins("mascot");
}

export function renderMascotCharacter(_colors: ChibiColors, palette: ThemePalette): string {
  return renderHybridCharacter("mascot", palette, {
    shadowCx: 112,
    shadowRx: 28,
    motionLeftArc: `
      <path d="M68 184 Q63.5 191 67.5 197" />
      <path d="M63.5 188 Q61 191.5 63.5 195" opacity="0.58" />
    `,
    motionRightArc: `
      <path d="M132 187 Q136 193.5 132.5 199.5" />
      <path d="M136.5 190.5 Q138.8 193.5 136.5 196.5" opacity="0.58" />
    `,
  });
}
