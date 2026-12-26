import type { ChibiColors, ThemePalette } from "../types";
import { getCharacterHipOrigins, renderHybridCharacter } from "./shared";

export function getCoderHipOrigins() {
  return getCharacterHipOrigins("coder");
}

export function renderCoderCharacter(_colors: ChibiColors, palette: ThemePalette): string {
  return renderHybridCharacter("coder", palette);
}
