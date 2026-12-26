import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const ROOT = process.cwd();
const ASSETS_DIR = path.join(ROOT, "assets");
const OUT_ROOT = path.join(ROOT, "src", "assets");

const SVG_CENTER_X = 120;
const LEDGE_Y = 168;
const TARGET_HAIR_TOP_Y = 40;
const TARGET_CANVAS_W = 260;

// Prefer assets/myimage.* if it is a 2x2 grid, else fall back to assets/reference.png / assets/chibis.*
async function findSheetImage() {
  const files = fs.readdirSync(ASSETS_DIR).filter((f) => /\.(png|jpe?g|webp)$/i.test(f));
  const candidates = [
    files.find((f) => /^myimage\./i.test(f)),
    files.find((f) => /^reference\.png$/i.test(f)),
    files.find((f) => /^chibis\./i.test(f)),
    ...files,
  ].filter(Boolean);

  for (const file of candidates) {
    const full = path.join(ASSETS_DIR, file);
    const meta = await sharp(full).metadata();
    const w = meta.width ?? 0;
    const h = meta.height ?? 0;
    if (w >= 700 && h >= 700 && Math.abs(w - h) / Math.max(w, h) < 0.15) {
      return { path: full, width: w, height: h };
    }
  }
  throw new Error(`No 2x2 character sheet image found inside ${ASSETS_DIR}`);
}

function colorDist(r1, g1, b1, r2, g2, b2) {
  const dr = r1 - r2;
  const dg = g1 - g2;
  const db = b1 - b2;
  return Math.sqrt(dr * dr + dg * dg + db * db);
}

/**
 * Flood-fills exterior background starting from the 4 edges + optional extra seeds.
 */
function floodFillBg(rgba, W, H, bgR, bgG, bgB, tolerance, extraSeeds = []) {
  const idx = (x, y) => (y * W + x) * 4;
  const visited = new Uint8Array(W * H);
  const queue = new Int32Array(W * H);
  let head = 0;
  let tail = 0;

  const trySeed = (x, y) => {
    if (x < 0 || y < 0 || x >= W || y >= H) return;
    const p = y * W + x;
    if (visited[p]) return;
    const i = p * 4;
    if (rgba[i + 3] === 0) {
      visited[p] = 1;
      queue[tail++] = p;
      return;
    }
    if (colorDist(rgba[i], rgba[i + 1], rgba[i + 2], bgR, bgG, bgB) <= tolerance) {
      visited[p] = 1;
      queue[tail++] = p;
    }
  };

  for (let x = 0; x < W; x++) {
    trySeed(x, 0);
    trySeed(x, H - 1);
  }
  for (let y = 0; y < H; y++) {
    trySeed(0, y);
    trySeed(W - 1, y);
  }
  for (const [sx, sy] of extraSeeds) {
    trySeed(sx, sy);
  }

  while (head < tail) {
    const p = queue[head++];
    const x = p % W;
    const y = (p - x) / W;
    if (x > 0) trySeed(x - 1, y);
    if (x + 1 < W) trySeed(x + 1, y);
    if (y > 0) trySeed(x, y - 1);
    if (y + 1 < H) trySeed(x, y + 1);
  }

  for (let p = 0; p < W * H; p++) {
    if (visited[p]) {
      rgba[p * 4 + 3] = 0;
    }
  }
  void idx;
}

/**
 * Removes disconnected floating components (motion ticks, stray specks, stray ledge fragments).
 */
function keepLargestComponent(rgba, W, H) {
  const queue = new Int32Array(W * H);
  const compLabel = new Int32Array(W * H);
  let bestLabel = 0;
  let bestCount = 0;
  let nextLabel = 1;

  for (let p = 0; p < W * H; p++) {
    if (rgba[p * 4 + 3] === 0 || compLabel[p] !== 0) continue;
    let qh = 0;
    let qt = 0;
    queue[qt++] = p;
    compLabel[p] = nextLabel;
    while (qh < qt) {
      const cur = queue[qh++];
      const cx = cur % W;
      const cy = (cur - cx) / W;
      const neighbors = [
        cx > 0 ? cur - 1 : -1,
        cx + 1 < W ? cur + 1 : -1,
        cy > 0 ? cur - W : -1,
        cy + 1 < H ? cur + W : -1,
      ];
      for (const n of neighbors) {
        if (n >= 0 && rgba[n * 4 + 3] > 0 && compLabel[n] === 0) {
          compLabel[n] = nextLabel;
          queue[qt++] = n;
        }
      }
    }
    if (qt > bestCount) {
      bestCount = qt;
      bestLabel = nextLabel;
    }
    nextLabel++;
  }

  for (let p = 0; p < W * H; p++) {
    if (compLabel[p] !== bestLabel) {
      rgba[p * 4 + 3] = 0;
    }
  }
  return bestCount;
}

/**
 * Un-premultiplies off-white background fringe from anti-aliased silhouette edges
 * so dark GitHub backgrounds (#0d1117) show ZERO white halo.
 */
function defringeEdges(rgba, W, H, bgR, bgG, bgB) {
  const nearBg = new Uint8Array(W * H);
  for (let y = 1; y < H - 1; y++) {
    for (let x = 1; x < W - 1; x++) {
      const p = y * W + x;
      if (rgba[p * 4 + 3] === 0) continue;
      if (
        rgba[(p - 1) * 4 + 3] === 0 ||
        rgba[(p + 1) * 4 + 3] === 0 ||
        rgba[(p - W) * 4 + 3] === 0 ||
        rgba[(p + W) * 4 + 3] === 0
      ) {
        nearBg[p] = 1;
      }
    }
  }
  for (let y = 1; y < H - 1; y++) {
    for (let x = 1; x < W - 1; x++) {
      const p = y * W + x;
      if (rgba[p * 4 + 3] === 0 || nearBg[p] === 1) continue;
      if (
        nearBg[p - 1] === 1 ||
        nearBg[p + 1] === 1 ||
        nearBg[p - W] === 1 ||
        nearBg[p + W] === 1
      ) {
        nearBg[p] = 2;
      }
    }
  }

  for (let p = 0; p < W * H; p++) {
    const ring = nearBg[p];
    if (ring === 0) continue;
    const i = p * 4;
    const r = rgba[i];
    const g = rgba[i + 1];
    const b = rgba[i + 2];
    const dist = colorDist(r, g, b, bgR, bgG, bgB);
    if (ring === 1) {
      if (dist < 62) {
        rgba[i + 3] = 0;
      } else if (dist < 220) {
        const alpha = Math.max(0.18, Math.min(1, (dist - 55) / 165));
        rgba[i] = Math.round(Math.max(0, (r - (1 - alpha) * bgR) / alpha));
        rgba[i + 1] = Math.round(Math.max(0, (g - (1 - alpha) * bgG) / alpha));
        rgba[i + 2] = Math.round(Math.max(0, (b - (1 - alpha) * bgB) / alpha));
        rgba[i + 3] = Math.round(alpha * 255);
      }
    } else if (ring === 2 && dist < 85) {
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      if (lum > 185) {
        rgba[i + 3] = 0;
      }
    }
  }
}

/**
 * Finds the horizontal dark ledge line spanning left/right margins.
 */
function detectLedge(rgba, W, H) {
  const idx = (x, y) => (y * W + x) * 4;
  const rows = [];
  for (let y = Math.floor(H * 0.55); y < H - 15; y++) {
    let dl = 0;
    let dr = 0;
    for (let x = Math.floor(W * 0.1); x < Math.floor(W * 0.26); x++) {
      const i = idx(x, y);
      if (rgba[i] < 120 && rgba[i + 1] < 120 && rgba[i + 2] < 135) dl++;
    }
    for (let x = Math.floor(W * 0.74); x < Math.floor(W * 0.9); x++) {
      const i = idx(x, y);
      if (rgba[i] < 120 && rgba[i + 1] < 120 && rgba[i + 2] < 135) dr++;
    }
    if (dl > W * 0.1 && dr > W * 0.1) rows.push(y);
  }
  const top = Math.min(...rows) - 2;
  const bot = Math.max(...rows) + 2;
  const mid = Math.round((top + bot) / 2);
  return { rows, top, bot, mid };
}

/**
 * Saves a trimmed RGBA buffer as a compact palette-quantized PNG and returns normalized bbox metadata.
 */
async function saveTrimmedLayer(buf, cropW, cropH, outDir, fileName) {
  let lx0 = cropW, lx1 = 0, ly0 = cropH, ly1 = 0;
  for (let y = 0; y < cropH; y++) {
    for (let x = 0; x < cropW; x++) {
      if (buf[(y * cropW + x) * 4 + 3] > 0) {
        if (x < lx0) lx0 = x;
        if (x > lx1) lx1 = x;
        if (y < ly0) ly0 = y;
        if (y > ly1) ly1 = y;
      }
    }
  }
  if (lx1 < lx0 || ly1 < ly0) {
    throw new Error(`Layer ${fileName} is empty!`);
  }
  const lw = lx1 - lx0 + 1;
  const lh = ly1 - ly0 + 1;
  const scale = TARGET_CANVAS_W / cropW;
  const outW = Math.max(1, Math.round(lw * scale));
  const outH = Math.max(1, Math.round(lh * scale));

  const outPath = path.join(outDir, fileName);
  const pngBuf = await sharp(Buffer.from(buf), {
    raw: { width: cropW, height: cropH, channels: 4 },
  })
    .extract({ left: lx0, top: ly0, width: lw, height: lh })
    .resize({ width: outW, height: outH, kernel: "lanczos3" })
    .png({ compressionLevel: 9, palette: true, quality: 92, effort: 10 })
    .toBuffer();

  fs.writeFileSync(outPath, pngBuf);
  const base64Bytes = Math.ceil(pngBuf.length / 3) * 4;
  console.log(
    `  ${fileName}: ${outW}x${outH}px, ${(pngBuf.length / 1024).toFixed(1)} KB PNG (~${(base64Bytes / 1024).toFixed(1)} KB b64)`,
  );
  return {
    bytes: pngBuf.length,
    base64Bytes,
    nx: lx0 / cropW,
    ny: ly0 / cropH,
    nw: lw / cropW,
    nh: lh / cropH,
  };
}

/**
 * Computes a clean splitX curve (array of length H) that follows the empty gap between left/right legs.
 * Works cleanly for BOTH vertical legs (coder/cozy) and angled/diagonal legs (gamer/mascot)!
 */
function buildLegSplitCurve(rgba, W, H, ledgeMid, minX, maxX, initialSplitX) {
  const idx = (x, y) => (y * W + x) * 4;
  const curve = new Int32Array(H);
  curve.fill(initialSplitX);

  let lastX = initialSplitX;
  for (let y = ledgeMid + 3; y < H; y++) {
    // Search +/- 24px around lastX for the widest contiguous transparent gap
    const sL = Math.max(minX, lastX - 24);
    const sR = Math.min(maxX, lastX + 24);
    let bestStart = -1;
    let bestLen = 0;
    let runStart = -1;
    let runLen = 0;

    for (let x = sL; x <= sR; x++) {
      if (rgba[idx(x, y) + 3] < 40) {
        if (runStart === -1) runStart = x;
        runLen++;
      } else {
        if (runLen > bestLen) {
          bestLen = runLen;
          bestStart = runStart;
        }
        runStart = -1;
        runLen = 0;
      }
    }
    if (runLen > bestLen) {
      bestLen = runLen;
      bestStart = runStart;
    }

    if (bestLen >= 3) {
      lastX = Math.round(bestStart + bestLen / 2);
    }
    curve[y] = lastX;
  }

  // Smooth the split curve lightly so the cut never zigzags
  const smoothed = new Int32Array(curve);
  for (let y = ledgeMid + 5; y < H - 2; y++) {
    smoothed[y] = Math.round(
      (curve[y - 2] + curve[y - 1] + curve[y] + curve[y + 1] + curve[y + 2]) / 5,
    );
  }
  return smoothed;
}

async function processCharacter(sheetPath, cfg) {
  console.log(`\n=== Processing ${cfg.name.toUpperCase()} ===`);
  const outDir = path.join(OUT_ROOT, cfg.name);
  fs.mkdirSync(outDir, { recursive: true });

  const { data: raw, info } = await sharp(sheetPath)
    .extract({ left: cfg.left, top: cfg.top, width: cfg.width, height: cfg.height })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const W = info.width;
  const H = info.height;
  const rgba = new Uint8ClampedArray(raw);
  const idx = (x, y) => (y * W + x) * 4;

  // Sample corner bg color
  const samples = [
    [4, 4],
    [W - 5, 4],
    [4, H - 5],
    [W - 5, H - 5],
  ];
  let bgR = 0, bgG = 0, bgB = 0;
  for (const [sx, sy] of samples) {
    const i = idx(sx, sy);
    bgR += rgba[i];
    bgG += rgba[i + 1];
    bgB += rgba[i + 2];
  }
  bgR = Math.round(bgR / 4);
  bgG = Math.round(bgG / 4);
  bgB = Math.round(bgB / 4);

  const ledge = detectLedge(rgba, W, H);
  console.log(`  Ledge rows: [${ledge.rows.join(", ")}], mid=${ledge.mid}`);

  // Measure horizontal body/thigh span just above the ledge line
  let spanL = W;
  let spanR = 0;
  for (let y = ledge.top - 6; y <= ledge.top - 1; y++) {
    for (let x = Math.floor(W * 0.16); x < Math.floor(W * 0.84); x++) {
      const i = idx(x, y);
      if (colorDist(rgba[i], rgba[i + 1], rgba[i + 2], bgR, bgG, bgB) > 28) {
        if (x < spanL) spanL = x;
        if (x > spanR) spanR = x;
      }
    }
  }
  console.log(`  Span above ledge: [${spanL}, ${spanR}]`);

  // Erase horizontal ledge line OUTSIDE the character's outer span
  for (let y = Math.max(0, ledge.top); y <= Math.min(H - 1, ledge.bot); y++) {
    for (let x = 0; x < W; x++) {
      if (x < spanL - 1 || x > spanR + 1) {
        const i = idx(x, y);
        rgba[i] = bgR;
        rgba[i + 1] = bgG;
        rgba[i + 2] = bgB;
      }
    }
  }

  // Also erase any horizontal ledge-line segment inside clear gaps right below the ledge!
  // For mascot, there is also a gap between the torso/thighs and the resting right paw hand.
  const gapProbeY = ledge.bot + 3;
  const clearHorizontalGapsOnLedge = (searchL, searchR) => {
    let runStart = -1;
    let runLen = 0;
    const clearRun = (x0, x1) => {
      if (x1 - x0 < 6) return;
      for (let y = Math.max(0, ledge.top); y <= Math.min(H - 1, ledge.bot); y++) {
        for (let x = x0 + 1; x <= x1 - 1; x++) {
          const i = idx(x, y);
          rgba[i] = bgR;
          rgba[i + 1] = bgG;
          rgba[i + 2] = bgB;
        }
      }
    };
    for (let x = searchL; x <= searchR; x++) {
      const i = idx(x, gapProbeY);
      const isWhite = colorDist(rgba[i], rgba[i + 1], rgba[i + 2], bgR, bgG, bgB) < 34;
      if (isWhite) {
        if (runStart === -1) runStart = x;
        runLen++;
      } else {
        if (runStart !== -1) clearRun(runStart, x - 1);
        runStart = -1;
        runLen = 0;
      }
    }
    if (runStart !== -1 && runLen >= 6) clearRun(runStart, searchR);
  };
  clearHorizontalGapsOnLedge(spanL + 4, spanR - 4);

  // Additional manual gap clear for mascot between torso right edge & resting hand
  if (cfg.name === "mascot") {
    for (let y = ledge.top - 1; y <= ledge.bot + 2; y++) {
      for (let x = 285; x <= 323; x++) {
        const i = idx(x, y);
        // Only clear dark ledge line pixels & bg
        if (rgba[i] < 130 && rgba[i + 1] < 130 && rgba[i + 2] < 145) {
          rgba[i] = bgR;
          rgba[i + 1] = bgG;
          rgba[i + 2] = bgB;
        }
      }
    }
  }

  // Flood-fill background to alpha=0
  floodFillBg(rgba, W, H, bgR, bgG, bgB, cfg.bgTolerance ?? 32, cfg.extraBgSeeds ?? []);
  keepLargestComponent(rgba, W, H);
  defringeEdges(rgba, W, H, bgR, bgG, bgB);

  // Clean small enclosed background pockets between mascot's right arm and body
  if (cfg.name === "mascot") {
    floodFillBg(rgba, W, H, bgR, bgG, bgB, 34, [[320, 344]]);
    defringeEdges(rgba, W, H, bgR, bgG, bgB);
  }

  // Measure tight bounding box of the clean character
  let minX = W, maxX = 0, minY = H, maxY = 0;
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (rgba[idx(x, y) + 3] > 20) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  const padX = 10;
  const padY = 2;
  const cropLeft = Math.max(0, minX - padX);
  const cropTop = Math.max(0, minY - padY);
  const cropRight = Math.min(W - 1, maxX + padX);
  const cropBottom = Math.min(H - 1, maxY + padY);
  const cropW = cropRight - cropLeft + 1;
  const cropH = cropBottom - cropTop + 1;

  // Build smart gap-following split curve between left & right dangling legs
  const initialSplitX = cfg.initialSplitX;
  const splitCurve = buildLegSplitCurve(rgba, W, H, ledge.mid, minX, maxX, initialSplitX);

  // Measure leg hip joint X right below ledge
  const measureLegJointX = (side) => {
    let sum = 0;
    let count = 0;
    for (let y = ledge.mid + 2; y <= ledge.mid + 12; y++) {
      const sx = splitCurve[y];
      const x0 = side === "left" ? minX : sx;
      const x1 = side === "left" ? sx : maxX + 1;
      for (let x = x0; x < x1; x++) {
        if (rgba[idx(x, y) + 3] > 60) {
          sum += x;
          count++;
        }
      }
    }
    return count > 0 ? sum / count : initialSplitX;
  };
  const leftJointX = measureLegJointX("left");
  const rightJointX = measureLegJointX("right");

  // Keep only the largest component of each leg layer so stray 2px specks are never included
  const pruneToLargest = (buf) => {
    const tmp = new Uint8ClampedArray(buf);
    keepLargestComponent(tmp, cropW, cropH);
    buf.set(tmp);
  };

  // Optional tail mask for mascot (clean narrow stem around x=346, y=318..336)
  const isTailPixel = (sx, sy) => {
    if (!cfg.hasTail) return false;
    return sx >= 346 && sy >= 232 && sy <= 342;
  };

  // Build aligned layer buffers
  const bodyBuf = new Uint8ClampedArray(cropW * cropH * 4);
  const legLBuf = new Uint8ClampedArray(cropW * cropH * 4);
  const legRBuf = new Uint8ClampedArray(cropW * cropH * 4);
  const tailBuf = cfg.hasTail ? new Uint8ClampedArray(cropW * cropH * 4) : null;

  const legOverlapTopY = ledge.mid - 14;
  const bodyCutY = ledge.mid + 1;

  for (let y = 0; y < cropH; y++) {
    const sy = cropTop + y;
    const splitXAtY = splitCurve[Math.min(H - 1, Math.max(0, sy))];

    for (let x = 0; x < cropW; x++) {
      const sx = cropLeft + x;
      const si = idx(sx, sy);
      const a = rgba[si + 3];
      if (a === 0) continue;

      const di = (y * cropW + x) * 4;
      const r = rgba[si];
      const g = rgba[si + 1];
      const b = rgba[si + 2];

      // Tail layer (mascot only): separate fluffy tail cleanly behind the hoodie!
      if (tailBuf && isTailPixel(sx, sy)) {
        // Keep slight overlap at stem (x=344..350) behind body.png so wag never detaches!
        tailBuf[di] = r;
        tailBuf[di + 1] = g;
        tailBuf[di + 2] = b;
        tailBuf[di + 3] = a;
        // Remove outer tail from bodyBuf (keep stem pixels x<=347 on body for clean edge)
        if (sx >= 348) continue;
      }

      if (sy <= bodyCutY) {
        // For mascot's resting hand on the right (x>=312), keep it inside body.png!
        bodyBuf[di] = r;
        bodyBuf[di + 1] = g;
        bodyBuf[di + 2] = b;
        bodyBuf[di + 3] = a;
      }

      if (sy >= legOverlapTopY) {
        // Exclude mascot's resting right hand from leg-right.png!
        if (cfg.name === "mascot" && sx >= 302) continue;
        // Also exclude gamer/cozy outer stray side pixels if any
        if (sx < splitXAtY) {
          legLBuf[di] = r;
          legLBuf[di + 1] = g;
          legLBuf[di + 2] = b;
          legLBuf[di + 3] = a;
        } else {
          legRBuf[di] = r;
          legRBuf[di + 1] = g;
          legRBuf[di + 2] = b;
          legRBuf[di + 3] = a;
        }
      }
    }
  }

  // Softly round hidden upper hip overlap edges on both legs so rotation never reveals a square corner
  const trimLegOverlapCorners = (buf, side) => {
    const cx = (side === "left" ? leftJointX : rightJointX) - cropLeft;
    const topY = legOverlapTopY - cropTop;
    const baseY = bodyCutY - cropTop;
    const radiusX = cfg.overlapRadius ?? 28;
    for (let y = topY; y < baseY; y++) {
      const t = (baseY - y) / Math.max(1, baseY - topY);
      const maxHalf = radiusX * (1 - t * t * 0.45);
      for (let x = 0; x < cropW; x++) {
        if (Math.abs(x - cx) > maxHalf) {
          buf[(y * cropW + x) * 4 + 3] = 0;
        }
      }
    }
  };
  trimLegOverlapCorners(legLBuf, "left");
  trimLegOverlapCorners(legRBuf, "right");
  pruneToLargest(legLBuf);
  pruneToLargest(legRBuf);
  if (tailBuf) pruneToLargest(tailBuf);

  const bodyMeta = await saveTrimmedLayer(bodyBuf, cropW, cropH, outDir, "body.png");
  const legLMeta = await saveTrimmedLayer(legLBuf, cropW, cropH, outDir, "leg-left.png");
  const legRMeta = await saveTrimmedLayer(legRBuf, cropW, cropH, outDir, "leg-right.png");
  const tailMeta = tailBuf ? await saveTrimmedLayer(tailBuf, cropW, cropH, outDir, "tail.png") : null;

  const totalPngKB =
    (bodyMeta.bytes + legLMeta.bytes + legRMeta.bytes + (tailMeta?.bytes ?? 0)) / 1024;
  const totalBase64KB =
    (bodyMeta.base64Bytes +
      legLMeta.base64Bytes +
      legRMeta.base64Bytes +
      (tailMeta?.base64Bytes ?? 0)) /
    1024;
  console.log(
    `  TOTAL PNG: ${totalPngKB.toFixed(1)} KB | TOTAL BASE64: ${totalBase64KB.toFixed(1)} KB`,
  );

  // Align EVERY character identically:
  // - Hair/hat/ear top = y = 40 (matching coder!)
  // - Sitting ledge line = y = 168 (matching coder!)
  // - Torso/visual center X = x = 120 (computed cleanly from cfg.centerX or span midpoint!)
  const hairTopInCrop = minY - cropTop;
  const ledgeInCrop = ledge.mid - cropTop;
  const svgScale = (LEDGE_Y - TARGET_HAIR_TOP_Y) / (ledgeInCrop - hairTopInCrop);

  const centerSourceX = cfg.centerX ?? (spanL + spanR) / 2;
  const originX = SVG_CENTER_X - (centerSourceX - cropLeft) * svgScale;
  const originY = LEDGE_Y - ledgeInCrop * svgScale;
  const fullSvgW = cropW * svgScale;
  const fullSvgH = cropH * svgScale;

  const toSvgRect = (m) => ({
    x: Number((originX + m.nx * fullSvgW).toFixed(2)),
    y: Number((originY + m.ny * fullSvgH).toFixed(2)),
    width: Number((m.nw * fullSvgW).toFixed(2)),
    height: Number((m.nh * fullSvgH).toFixed(2)),
  });

  const meta = {
    body: toSvgRect(bodyMeta),
    legLeft: toSvgRect(legLMeta),
    legRight: toSvgRect(legRMeta),
    ...(tailMeta ? { tail: toSvgRect(tailMeta) } : {}),
    pivots: {
      left: {
        x: Number((originX + (leftJointX - cropLeft) * svgScale).toFixed(2)),
        y: Number((LEDGE_Y - 1.5).toFixed(2)),
      },
      right: {
        x: Number((originX + (rightJointX - cropLeft) * svgScale).toFixed(2)),
        y: Number((LEDGE_Y - 1.5).toFixed(2)),
      },
      ...(tailMeta
        ? {
            tail: {
              x: Number((originX + (347 - cropLeft) * svgScale).toFixed(2)),
              y: Number((originY + (328 - cropTop) * svgScale).toFixed(2)),
            },
          }
        : {}),
    },
    stats: {
      totalPngKB: Number(totalPngKB.toFixed(1)),
      totalBase64KB: Number(totalBase64KB.toFixed(1)),
    },
  };

  fs.writeFileSync(path.join(outDir, "meta.json"), JSON.stringify(meta, null, 2));
  console.log("  Saved meta.json:", JSON.stringify(meta.pivots));
}

async function run() {
  const sheet = await findSheetImage();
  const qw = Math.floor(sheet.width / 2);
  const qh = Math.floor(sheet.height / 2);
  console.log(`Using sheet: ${sheet.path} (${sheet.width}x${sheet.height})`);

  // Leave src/assets/coder/ untouched — process gamer, cozy, mascot!
  await processCharacter(sheet.path, {
    name: "gamer",
    left: qw,
    top: 0,
    width: qw,
    height: qh,
    initialSplitX: 256,
    centerX: 262,
    overlapRadius: 34,
  });

  await processCharacter(sheet.path, {
    name: "cozy",
    left: 0,
    top: qh,
    width: qw,
    height: qh,
    initialSplitX: 277,
    centerX: 274,
    bgTolerance: 24, // protect cozy's soft cream sweater & knit leggings
    overlapRadius: 26,
  });

  await processCharacter(sheet.path, {
    name: "mascot",
    left: qw,
    top: qh,
    width: qw,
    height: qh,
    initialSplitX: 226,
    centerX: 266,
    hasTail: true,
    overlapRadius: 30,
  });

  console.log("\nDone! coder was kept untouched.");
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
