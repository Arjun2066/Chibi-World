import {
  type CharacterId,
  SPEED_DURATIONS,
  type SpeedId,
  VIBE_PRESETS,
  type VibeId,
} from "./types";

export interface HipOrigins {
  left: { x: number; y: number };
  right: { x: number; y: number };
  neck: { x: number; y: number };
  tail?: { x: number; y: number };
}

/**
 * Generates GitHub-README-compatible inline CSS @keyframes inside <style>.
 * Uses explicit pixel transform-origin with transform-box: view-box so legs
 * (and mascot's tail) pivot smoothly without detaching.
 */
export function buildAnimationsCss(
  char: CharacterId,
  speed: SpeedId,
  vibe: VibeId,
  origins: HipOrigins,
): string {
  const baseDuration = SPEED_DURATIONS[speed];
  const { left, right, neck, tail } = origins;
  const vibeFilter = VIBE_PRESETS[vibe].filter;

  // Signature pacing per character
  const paceMultiplier =
    char === "gamer" ? 0.78 : char === "cozy" ? 1.28 : char === "mascot" ? 0.92 : 1;
  const duration =
    baseDuration === 0 ? 0 : Number((baseDuration * paceMultiplier).toFixed(2));

  const filterCss = vibeFilter
    ? `
    .chibi-character {
      filter: ${vibeFilter};
    }`
    : "";

  const tailOrigin = tail
    ? `
    .mascot-tail {
      transform-box: view-box;
      transform-origin: ${tail.x}px ${tail.y}px;
    }`
    : "";

  const baseOrigins = `${filterCss}
    .left-leg,
    .leg-left {
      transform-box: view-box;
      transform-origin: ${left.x}px ${left.y}px;
    }
    .right-leg,
    .leg-right {
      transform-box: view-box;
      transform-origin: ${right.x}px ${right.y}px;
    }
    .chibi-body,
    .head-group {
      transform-box: view-box;
      transform-origin: ${neck.x}px ${neck.y}px;
    }${tailOrigin}
    .motion-lines {
      opacity: 0.72;
    }
  `;

  if (duration === 0) {
    return `${baseOrigins}
    .motion-lines { opacity: 0; }`;
  }

  // Signature swing angles per character (keeps inward swing clear of collisions)
  let leftA = 6.5;
  let leftB = -2.5;
  let rightA = 2.5;
  let rightB = -6.5;

  if (char === "gamer") {
    leftA = 8.5;
    leftB = -3.5;
    rightA = 3.5;
    rightB = -7.5;
  } else if (char === "cozy") {
    leftA = 4.5;
    leftB = -2;
    rightA = 2;
    rightB = -4.5;
  } else if (char === "mascot") {
    leftA = 7;
    leftB = -3;
    rightA = 3;
    rightB = -7;
  }

  const extraAnimations =
    char === "cozy"
      ? `
    .chibi-body {
      animation: cozy-breathe ${Number((duration * 1.4).toFixed(2))}s ease-in-out infinite;
    }
    @keyframes cozy-breathe {
      0%, 100% { transform: translateY(0px); }
      50% { transform: translateY(1.2px); }
    }`
      : char === "mascot" && tail
        ? `
    .mascot-tail {
      animation: tail-wag ${Number((duration * 0.95).toFixed(2))}s ease-in-out infinite;
    }
    @keyframes tail-wag {
      0%, 100% { transform: rotate(-5.5deg); }
      50% { transform: rotate(6.5deg); }
    }`
        : "";

  return `${baseOrigins}
    .left-leg,
    .leg-left {
      animation: swing-left ${duration}s ease-in-out infinite;
    }
    .right-leg,
    .leg-right {
      animation: swing-right ${duration}s ease-in-out infinite;
    }
    .motion-left {
      animation: motion-pulse-a ${duration}s ease-in-out infinite;
    }
    .motion-right {
      animation: motion-pulse-b ${duration}s ease-in-out infinite;
    }${extraAnimations}

    @keyframes swing-left {
      0%, 100% {
        transform: rotate(${leftA}deg);
      }
      50% {
        transform: rotate(${leftB}deg);
      }
    }

    @keyframes swing-right {
      0%, 100% {
        transform: rotate(${rightA}deg);
      }
      50% {
        transform: rotate(${rightB}deg);
      }
    }

    @keyframes motion-pulse-a {
      0%, 100% { opacity: 0.75; }
      50% { opacity: 0.14; }
    }

    @keyframes motion-pulse-b {
      0%, 100% { opacity: 0.14; }
      50% { opacity: 0.75; }
    }
  `;
}
