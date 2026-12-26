import type { ChibiColors, ThemePalette } from "../types";
import { getCharacterHipOrigins, renderHybridCharacter } from "./shared";

export function getGamerHipOrigins() {
  return getCharacterHipOrigins("gamer");
}

export function renderGamerCharacter(_colors: ChibiColors, palette: ThemePalette): string {
  return renderHybridCharacter("gamer", palette, {
    shadowCx: 118,
    shadowRx: 27,
    motionLeftArc: `
      <path d="M72 183 Q67 190 71 196" />
      <path d="M67 187 Q64.5 190.5 67 194" opacity="0.58" />
    `,
    motionRightArc: `
      <path d="M145 186 Q149 193 145.5 199" />
      <path d="M149.8 189.5 Q152 193 149.8 196.5" opacity="0.58" />
    `,
  });
}
