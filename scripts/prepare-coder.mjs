import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const ROOT = process.cwd();
const ASSETS_DIR = path.join(ROOT, "assets");
const OUT_DIR = path.join(ROOT, "src", "assets", "coder");

// Locate source image: prefer assets/myimage*, fall back to assets/chibis.*
function findSourceImage() {
  if (!fs.existsSync(ASSETS_DIR)) {
    throw new Error(`Missing assets directory: ${ASSETS_DIR}`);
  }
  const files = fs.readdirSync(ASSETS_DIR).filter((f) => /\.(png|jpe?g|webp)$/i.test(f));
  const preferred = files.find((f) => /^myimage\./i.test(f));
  const fallback = files.find((f) => /^chibis\./i.test(f));
  const chosen = preferred ?? fallback ?? files[0];
  if (!chosen) {
    throw new Error(`No image found inside ${ASSETS_DIR}`);
  }
  return path.join(ASSETS_DIR, chosen);
}

function colorDist(r1, g1, b1, r2, g2, b2) {
  const dr = r1 - r2;
  const dg = g1 - g2;
  const db = b1 - b2;
  return Math.sqrt(dr * dr + dg * dg + db * db);
}

async function run() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const srcPath = findSourceImage();
  console.log("Source image:", srcPath);

  const srcMeta = await sharp(srcPath).metadata();
  const srcW = srcMeta.width ?? 1024;
  const srcH = srcMeta.height ?? 1024;

  // Detect 2x2 grid sheet vs single character
  const isGrid = srcW >= 700 && srcH >= 700 && Math.abs(srcW - srcH) / Math.max(srcW, srcH) < 0.15;
  const extractRegion = isGrid
    ? { left: 0, top: 0, width: Math.floor(srcW / 2), height: Math.floor(srcH / 2) }
    : { left: 0, top: 0, width: srcW, height: srcH };

  console.log(isGrid ? "Detected 2x2 grid — cropping top-left coder character" : "Single character image");

  const { data: raw, info } = await sharp(srcPath)
    .extract(extractRegion)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const W = info.width;
  const H = info.height;
  const rgba = new Uint8ClampedArray(raw);

  const idx = (x, y) => (y * W + x) * 4;

  // Sample background color from the 4 corners of the quadrant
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
  bgR = Math.round(bgR / samples.length);
  bgG = Math.round(bgG / samples.length);
  bgB = Math.round(bgB / samples.length);
  console.log("Detected bg color:", [bgR, bgG, bgB]);

  // 1. Detect horizontal drawn ledge line rows (so we can erase the line outside the character)
  const ledgeRows = [];
  for (let y = Math.floor(H * 0.55); y < H - 10; y++) {
    let darkLeft = 0;
    let darkRight = 0;
    for (let x = Math.floor(W * 0.14); x < Math.floor(W * 0.32); x++) {
      const i = idx(x, y);
      if (rgba[i] < 120 && rgba[i + 1] < 120 && rgba[i + 2] < 135) darkLeft++;
    }
    for (let x = Math.floor(W * 0.68); x < Math.floor(W * 0.86); x++) {
      const i = idx(x, y);
      if (rgba[i] < 120 && rgba[i + 1] < 120 && rgba[i + 2] < 135) darkRight++;
    }
    if (darkLeft > W * 0.1 && darkRight > W * 0.1) {
      ledgeRows.push(y);
    }
  }
  const ledgeTop = ledgeRows.length ? Math.min(...ledgeRows) - 2 : Math.round(H * 0.768);
  const ledgeBot = ledgeRows.length ? Math.max(...ledgeRows) + 2 : Math.round(H * 0.774);
  const ledgeMid = Math.round((ledgeTop + ledgeBot) / 2);
  console.log("Detected ledge line rows:", ledgeRows, "-> clearing outside thighs, mid =", ledgeMid);

  // Measure horizontal thigh span just above the ledge line so we preserve 100% of the jeans
  let thighLeft = W;
  let thighRight = 0;
  const probeY = ledgeTop - 4;
  for (let x = Math.floor(W * 0.2); x < Math.floor(W * 0.8); x++) {
    const i = idx(x, probeY);
    if (colorDist(rgba[i], rgba[i + 1], rgba[i + 2], bgR, bgG, bgB) > 28) {
      if (x < thighLeft) thighLeft = x;
      if (x > thighRight) thighRight = x;
    }
  }
  console.log("Thigh span just above ledge:", { thighLeft, thighRight });

  // Erase the drawn horizontal ledge line OUTSIDE the character's thigh bounds (with 1px padding)
  for (let y = Math.max(0, ledgeTop); y <= Math.min(H - 1, ledgeBot); y++) {
    for (let x = 0; x < W; x++) {
      if (x < thighLeft - 1 || x > thighRight + 1) {
        const i = idx(x, y);
        rgba[i] = bgR;
        rgba[i + 1] = bgG;
        rgba[i + 2] = bgB;
      }
    }
  }

  // Find inner-leg empty gap directly below the ledge so we remove ONLY the stray horizontal ledge line
  // between the two legs without biting into either leg's dark inner outline!
  const midXProbe = Math.round((thighLeft + thighRight) / 2);
  const gapProbeY = ledgeBot + 2;
  let innerGapL = midXProbe;
  let innerGapR = midXProbe;
  while (innerGapL > thighLeft && colorDist(rgba[idx(innerGapL, gapProbeY)], rgba[idx(innerGapL, gapProbeY) + 1], rgba[idx(innerGapL, gapProbeY) + 2], bgR, bgG, bgB) < 40) {
    innerGapL--;
  }
  while (innerGapR < thighRight && colorDist(rgba[idx(innerGapR, gapProbeY)], rgba[idx(innerGapR, gapProbeY) + 1], rgba[idx(innerGapR, gapProbeY) + 2], bgR, bgG, bgB) < 40) {
    innerGapR++;
  }
  console.log("Inner leg gap X (just below ledge):", { innerGapL, innerGapR });
  if (innerGapR - innerGapL > 8) {
    for (let y = Math.max(0, ledgeTop); y <= Math.min(H - 1, ledgeBot); y++) {
      for (let x = innerGapL + 1; x <= innerGapR - 1; x++) {
        const i = idx(x, y);
        rgba[i] = bgR;
        rgba[i + 1] = bgG;
        rgba[i + 2] = bgB;
      }
    }
  }

  // Also erase tiny thin horizontal dark residue right at the outer hip corner on the ledge rows
  // (smoothly reconnect vertical thigh outline later via connected-component flood-fill).

  // 2. Flood-fill exterior background from all 4 borders -> alpha = 0
  const visited = new Uint8Array(W * H);
  const isBg = new Uint8Array(W * H);
  const queue = new Int32Array(W * H);
  let head = 0;
  let tail = 0;

  const BG_TOLERANCE = 32;
  const trySeed = (x, y) => {
    const p = y * W + x;
    if (visited[p]) return;
    const i = p * 4;
    if (colorDist(rgba[i], rgba[i + 1], rgba[i + 2], bgR, bgG, bgB) <= BG_TOLERANCE) {
      visited[p] = 1;
      isBg[p] = 1;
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

  while (head < tail) {
    const p = queue[head++];
    const x = p % W;
    const y = (p - x) / W;
    if (x > 0) trySeed(x - 1, y);
    if (x + 1 < W) trySeed(x + 1, y);
    if (y > 0) trySeed(x, y - 1);
    if (y + 1 < H) trySeed(x, y + 1);
  }

  // Apply flood-fill transparency
  for (let p = 0; p < W * H; p++) {
    if (isBg[p]) {
      rgba[p * 4 + 3] = 0;
    }
  }

  // 3. Keep ONLY the largest connected opaque component (removes floating motion-arc ticks & stray specks!)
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
  console.log("Kept main character component:", bestCount, "px");

  // 4. Clean anti-aliased edge de-fringing (eliminates white halo on dark GitHub backgrounds!)
  // Pass A: Compute distance-from-transparency (up to 3px)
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

  // Pass B: Un-premultiply light background contamination on outer boundary pixels
  // Only affects bright pixels near the transparent silhouette (dark outline ink stays solid & crisp).
  for (let p = 0; p < W * H; p++) {
    const ring = nearBg[p];
    if (ring === 0) continue;
    const i = p * 4;
    const r = rgba[i];
    const g = rgba[i + 1];
    const b = rgba[i + 2];
    const dist = colorDist(r, g, b, bgR, bgG, bgB);
    // Max distance from off-white bg [243,247,250] to dark navy outline [38,44,58] is ~350
    if (ring === 1) {
      if (dist < 62) {
        rgba[i + 3] = 0;
      } else if (dist < 220) {
        // Soft anti-aliased edge: compute true coverage & replace RGB with clean outline tint
        const alpha = Math.max(0.18, Math.min(1, (dist - 55) / 165));
        rgba[i] = Math.round(Math.max(0, (r - (1 - alpha) * bgR) / alpha));
        rgba[i + 1] = Math.round(Math.max(0, (g - (1 - alpha) * bgG) / alpha));
        rgba[i + 2] = Math.round(Math.max(0, (b - (1 - alpha) * bgB) / alpha));
        rgba[i + 3] = Math.round(alpha * 255);
      }
    } else if (ring === 2 && dist < 85) {
      // Remove any 2nd-pixel bright halo right outside dark ink
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      if (lum > 185) {
        rgba[i + 3] = 0;
      }
    }
  }

  // 5. Measure tight bounding box of the clean transparent character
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

  // Add subtle 8px padding horizontally (gives swinging legs clean breathing room!) and 2px vertically
  const padX = 12;
  const padY = 2;
  const cropLeft = Math.max(0, minX - padX);
  const cropTop = Math.max(0, minY - padY);
  const cropRight = Math.min(W - 1, maxX + padX);
  const cropBottom = Math.min(H - 1, maxY + padY);
  const cropW = cropRight - cropLeft + 1;
  const cropH = cropBottom - cropTop + 1;
  console.log("Clean character crop:", { cropLeft, cropTop, cropW, cropH, ledgeMid });

  // Measure exact horizontal center gap between the two lower legs (y = ledgeMid + 6 .. ledgeMid + 35)
  let gapSum = 0;
  let gapCount = 0;
  for (let y = ledgeMid + 6; y < Math.min(maxY - 25, ledgeMid + 38); y++) {
    // Scan from character midpoint outward to find empty gap
    const mid = Math.round((thighLeft + thighRight) / 2);
    let gl = mid;
    let gr = mid;
    while (gl > minX && rgba[idx(gl, y) + 3] < 40) gl--;
    while (gr < maxX && rgba[idx(gr, y) + 3] < 40) gr++;
    if (gr - gl > 8) {
      gapSum += (gl + gr) / 2;
      gapCount++;
    }
  }
  const splitX = gapCount > 0 ? Math.round(gapSum / gapCount) : Math.round((thighLeft + thighRight) / 2);
  console.log("Leg center split X:", splitX);

  // Measure center-of-mass X of each leg right at the hip/ledge joint for exact transform-origin
  const measureLegJointX = (xStart, xEnd) => {
    let sum = 0;
    let count = 0;
    for (let y = ledgeMid + 1; y <= ledgeMid + 12; y++) {
      for (let x = xStart; x < xEnd; x++) {
        if (rgba[idx(x, y) + 3] > 60) {
          sum += x;
          count++;
        }
      }
    }
    return count > 0 ? sum / count : (xStart + xEnd) / 2;
  };
  const leftJointX = measureLegJointX(minX, splitX);
  const rightJointX = measureLegJointX(splitX, maxX + 1);
  console.log("Leg hip pivot X (source coords):", { leftJointX: leftJointX.toFixed(1), rightJointX: rightJointX.toFixed(1) });

  // 6. Build the 3 aligned full-canvas RGBA layers:
  //    - body: everything from top down to the curved thigh/ledge bottom (y <= ledgeMid + 1)
  //            Softly rounded cutout where the gap between legs begins so swinging never reveals a harsh step.
  //    - leg-left: left half (x < splitX), starting HIGHER at y = ledgeMid - 14 so rounded top overlaps cleanly BEHIND body.png!
  //    - leg-right: right half (x >= splitX), starting HIGHER at y = ledgeMid - 14 so rounded top overlaps cleanly BEHIND body.png!
  const bodyBuf = new Uint8ClampedArray(cropW * cropH * 4);
  const legLBuf = new Uint8ClampedArray(cropW * cropH * 4);
  const legRBuf = new Uint8ClampedArray(cropW * cropH * 4);

  const legOverlapTopY = ledgeMid - 14;
  // Softly arch body's bottom cutoff right at the ledge line so upper thighs rest flush on y=168
  const bodyCutY = ledgeMid + 1;

  for (let y = 0; y < cropH; y++) {
    const sy = cropTop + y;
    for (let x = 0; x < cropW; x++) {
      const sx = cropLeft + x;
      const si = idx(sx, sy);
      const a = rgba[si + 3];
      if (a === 0) continue;

      const di = (y * cropW + x) * 4;
      const r = rgba[si];
      const g = rgba[si + 1];
      const b = rgba[si + 2];

      // Body layer: upper character down to ledge line (with tiny smooth 1px rounding near outer hips)
      if (sy <= bodyCutY) {
        bodyBuf[di] = r;
        bodyBuf[di + 1] = g;
        bodyBuf[di + 2] = b;
        bodyBuf[di + 3] = a;
      }

      // Legs: overlap cleanly behind body.png so pivoting +/-6deg NEVER opens a gap!
      if (sy >= legOverlapTopY) {
        if (sx < splitX) {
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

  // Round the top inner corners of leg-left / leg-right slightly above bodyCutY so the hidden overlap
  // stays cleanly behind the jeans lap during rotation.
  const trimLegOverlapCorners = (buf, side) => {
    const cx = side === "left" ? leftJointX - cropLeft : rightJointX - cropLeft;
    const topY = legOverlapTopY - cropTop;
    const baseY = bodyCutY - cropTop;
    const radiusX = 28;
    for (let y = topY; y < baseY; y++) {
      const t = (baseY - y) / Math.max(1, baseY - topY); // 0 at base, 1 at top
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

  // 7. Resize cleanly to ~160–240px crisp retina-friendly target so TOTAL base64 SVG stays well under 120KB!
  //    Target width ~152px (scaled tightly into 240x240 SVG viewBox at ~96px wide, ~1.6x retina crispness!).
  //    Wait: let's check actual byte size with sharp palette PNG compression!
  const targetW = 260;
  const targetH = Math.round((cropH / cropW) * targetW);

  const saveLayer = async (buf, fileName) => {
    const outPath = path.join(OUT_DIR, fileName);
    const pngBuf = await sharp(Buffer.from(buf), {
      raw: { width: cropW, height: cropH, channels: 4 },
    })
      .resize({ width: targetW, height: targetH, kernel: "lanczos3" })
      .png({ compressionLevel: 9, palette: true, quality: 92, effort: 10 })
      .toBuffer();
    fs.writeFileSync(outPath, pngBuf);
    console.log(`Saved ${fileName}: ${pngBuf.length} bytes (${(pngBuf.length / 1024).toFixed(1)} KB)`);
    return pngBuf.length;
  };

  // Actually trim each layer to its own tight bounding box (MASSIVE size savings + clean pivot metadata!)
  const saveTrimmedLayer = async (buf, fileName) => {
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
    const lw = lx1 - lx0 + 1;
    const lh = ly1 - ly0 + 1;
    const scale = targetW / cropW;
    const outW = Math.max(1, Math.round(lw * scale));
    const outH = Math.max(1, Math.round(lh * scale));

    const outPath = path.join(OUT_DIR, fileName);
    const pngBuf = await sharp(Buffer.from(buf), {
      raw: { width: cropW, height: cropH, channels: 4 },
    })
      .extract({ left: lx0, top: ly0, width: lw, height: lh })
      .resize({ width: outW, height: outH, kernel: "lanczos3" })
      .png({ compressionLevel: 9, palette: true, quality: 92, effort: 10 })
      .toBuffer();
    fs.writeFileSync(outPath, pngBuf);
    const base64Len = Math.ceil(pngBuf.length / 3) * 4;
    console.log(
      `Saved ${fileName}: ${outW}x${outH}px, ${(pngBuf.length / 1024).toFixed(1)} KB PNG (~${(base64Len / 1024).toFixed(1)} KB b64)`,
    );
    return {
      fileName,
      bytes: pngBuf.length,
      base64Bytes: base64Len,
      // Normalized box coordinates inside the cropW x cropH canvas (0..1)
      nx: lx0 / cropW,
      ny: ly0 / cropH,
      nw: lw / cropW,
      nh: lh / cropH,
    };
  };

  const bodyMeta = await saveTrimmedLayer(bodyBuf, "body.png");
  const legLMeta = await saveTrimmedLayer(legLBuf, "leg-left.png");
  const legRMeta = await saveTrimmedLayer(legRBuf, "leg-right.png");

  const totalPngKB = (bodyMeta.bytes + legLMeta.bytes + legRMeta.bytes) / 1024;
  const totalB64KB = (bodyMeta.base64Bytes + legLMeta.base64Bytes + legRMeta.base64Bytes) / 1024;
  console.log(`TOTAL PNG: ${totalPngKB.toFixed(1)} KB | TOTAL BASE64 IN SVG: ${totalB64KB.toFixed(1)} KB`);

  // Compute SVG placement so ledgeMid aligns EXACTLY to y = 168 and character center aligns to x = 120!
  // We place the top of hair right at y = 40 (giving clean room above for speech bubble y = 4.5..30.5).
  const SVG_CENTER_X = 120;
  const LEDGE_Y = 168;
  const TARGET_HAIR_TOP_Y = 40;

  const hairTopInCrop = minY - cropTop;
  const ledgeInCrop = ledgeMid - cropTop;
  const svgScale = (LEDGE_Y - TARGET_HAIR_TOP_Y) / (ledgeInCrop - hairTopInCrop);

  const charCenterInCrop = (thighLeft + thighRight) / 2 - cropLeft;
  const originX = SVG_CENTER_X - charCenterInCrop * svgScale;
  const originY = LEDGE_Y - ledgeInCrop * svgScale;
  const fullSvgW = cropW * svgScale;
  const fullSvgH = cropH * svgScale;

  const toSvgRect = (m) => ({
    x: Number((originX + m.nx * fullSvgW).toFixed(2)),
    y: Number((originY + m.ny * fullSvgH).toFixed(2)),
    width: Number((m.nw * fullSvgW).toFixed(2)),
    height: Number((m.nh * fullSvgH).toFixed(2)),
  });

  const leftPivot = {
    x: Number((originX + (leftJointX - cropLeft) * svgScale).toFixed(2)),
    y: Number((LEDGE_Y - 1.5).toFixed(2)),
  };
  const rightPivot = {
    x: Number((originX + (rightJointX - cropLeft) * svgScale).toFixed(2)),
    y: Number((LEDGE_Y - 1.5).toFixed(2)),
  };

  const meta = {
    body: toSvgRect(bodyMeta),
    legLeft: toSvgRect(legLMeta),
    legRight: toSvgRect(legRMeta),
    pivots: {
      left: leftPivot,
      right: rightPivot,
    },
    stats: {
      totalPngKB: Number(totalPngKB.toFixed(1)),
      totalBase64KB: Number(totalB64KB.toFixed(1)),
    },
  };

  fs.writeFileSync(path.join(OUT_DIR, "meta.json"), JSON.stringify(meta, null, 2));
  console.log("Saved src/assets/coder/meta.json:", JSON.stringify(meta, null, 2));
  // Keep saveLayer referenced unused avoidance
  void saveLayer;
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
