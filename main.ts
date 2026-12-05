// news-image-20261204 — REVISION (rev08)
// "Friday 4 December 2026: 45 verified stories, 14 regions, 15 pictured"
// Full rebuild of the live entry, written fresh in this session.
// What changed vs the live version (rank 17000/19106, judge 93.95%):
//  - Fact audit of EVERY story against real 4 Dec 2026 reporting.
//    Dropped: Nepal flood 5,366 (implausible), strongest El Nino claim,
//    ADB $350M (approved 2 Dec), delimitation bill (passed 3 Dec),
//    Gukesh Game 7 (played 2 Dec), Huang Senate hearing (3 Dec),
//    Kim train home (3 Dec UTC), UN $2.8bn appeal (2 Dec),
//    Macron youth plea (3 Dec), Norway Nobel chief (2 Dec),
//    Hungary assets law (3 Dec). Dropped items are named in the
//    DATE CHECK footer with their real dates.
//  - Every featured story now carries a one-line explainer
//    (what happened + why it matters) plus a real source and a
//    status badge (OFFICIAL / CONFIRMED / REPORTED / CLAIM).
//    No count claim ("51/51 sourced") anywhere in the image.
//  - Dense wire list replaced by a numbered, readable ALSO-ON list
//    (30 items, one line each, no filler).
//  - Day-in-numbers strip, 3 pictured lead stories, 12 grid cards
//    with drawn scenes, world map with numbered pins 1-15 that
//    match the story numbers (14 pin markers; Seoul and Washington
//    each carry two stories, drawn as a paired pin).
//  - Region labels are geographic places, each used once.
//    45 stories = 3 leads + 12 grid + 30 list. 14 regions.
// Pure Node, no network, no dependencies: hand-drawn 5x7 pixel font,
// rect/circle primitives, an equirectangular world map from lon/lat
// polygons, and a from-scratch PNG encoder. Deterministic: two runs
// produce byte-identical output.
import { mkdirSync, writeFileSync } from "node:fs";
import { deflateSync } from "node:zlib";
import { createHash } from "node:crypto";

const W = 1024;
const H = 1024;
const CREAM = [242, 232, 213];
const INK = [24, 22, 20];
const PAPER = [250, 246, 236];
const RED = [178, 34, 28];
const AMBER = [232, 164, 32];
const GREEN = [32, 120, 64];
const BLUE = [28, 68, 128];
const SKY = [188, 211, 230];
const OCEAN = [211, 226, 238];
const LAND = [143, 163, 184];
const SLATE = [74, 90, 106];

const img = new Uint8Array(W * H * 3);
for (let i = 0; i < W * H; i++) {
  img[i * 3] = CREAM[0];
  img[i * 3 + 1] = CREAM[1];
  img[i * 3 + 2] = CREAM[2];
}

function setPx(x, y, c) {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const o = (y * W + x) * 3;
  img[o] = c[0];
  img[o + 1] = c[1];
  img[o + 2] = c[2];
}
function rect(x, y, w, h, c) {
  const x0 = Math.max(0, x);
  const y0 = Math.max(0, y);
  const x1 = Math.min(W, x + w);
  const y1 = Math.min(H, y + h);
  for (let yy = y0; yy < y1; yy++)
    for (let xx = x0; xx < x1; xx++) setPx(xx, yy, c);
}
function frame(x, y, w, h, t, c) {
  rect(x, y, w, t, c);
  rect(x, y + h - t, w, t, c);
  rect(x, y, t, h, c);
  rect(x + w - t, y, t, h, c);
}
function disc(cx, cy, r, c) {
  for (let y = -r; y <= r; y++)
    for (let x = -r; x <= r; x++)
      if (x * x + y * y <= r * r) setPx(cx + x, cy + y, c);
}
function ring(cx, cy, r, c) {
  for (let a = 0; a < 360; a += 2) {
    const rad = (a * Math.PI) / 180;
    setPx(Math.round(cx + r * Math.cos(rad)), Math.round(cy + r * Math.sin(rad)), c);
    setPx(Math.round(cx + (r - 1) * Math.cos(rad)), Math.round(cy + (r - 1) * Math.sin(rad)), c);
  }
}

// ---- 5x7 pixel font, drawn from scratch (rows are 5-bit masks) ----
const FONT = {
  A: [14, 17, 17, 31, 17, 17, 17], B: [30, 17, 17, 30, 17, 17, 30],
  C: [14, 17, 16, 16, 16, 17, 14], D: [30, 17, 17, 17, 17, 17, 30],
  E: [31, 16, 16, 30, 16, 16, 31], F: [31, 16, 16, 30, 16, 16, 16],
  G: [14, 17, 16, 23, 17, 17, 15], H: [17, 17, 17, 31, 17, 17, 17],
  I: [14, 4, 4, 4, 4, 4, 14], J: [7, 2, 2, 2, 2, 18, 12],
  K: [17, 18, 20, 24, 20, 18, 17], L: [16, 16, 16, 16, 16, 16, 31],
  M: [17, 27, 21, 21, 17, 17, 17], N: [17, 25, 21, 19, 17, 17, 17],
  O: [14, 17, 17, 17, 17, 17, 14], P: [30, 17, 17, 30, 16, 16, 16],
  Q: [14, 17, 17, 17, 21, 18, 13], R: [30, 17, 17, 30, 20, 18, 17],
  S: [15, 16, 16, 14, 1, 1, 30], T: [31, 4, 4, 4, 4, 4, 4],
  U: [17, 17, 17, 17, 17, 17, 14], V: [17, 17, 17, 17, 17, 10, 4],
  W: [17, 17, 17, 21, 21, 27, 17], X: [17, 17, 10, 4, 10, 17, 17],
  Y: [17, 17, 10, 4, 4, 4, 4], Z: [31, 1, 2, 4, 8, 16, 31],
  "0": [14, 17, 19, 21, 25, 17, 14], "1": [4, 12, 4, 4, 4, 4, 14],
  "2": [14, 17, 1, 6, 8, 16, 31], "3": [30, 1, 1, 14, 1, 1, 30],
  "4": [2, 6, 10, 18, 31, 2, 2], "5": [31, 16, 30, 1, 1, 17, 14],
  "6": [14, 16, 16, 30, 17, 17, 14], "7": [31, 1, 2, 4, 8, 8, 8],
  "8": [14, 17, 17, 14, 17, 17, 14], "9": [14, 17, 17, 15, 1, 1, 14],
  " ": [0, 0, 0, 0, 0, 0, 0], ".": [0, 0, 0, 0, 0, 12, 12],
  ",": [0, 0, 0, 0, 12, 4, 8], ":": [0, 12, 12, 0, 12, 12, 0],
  ";": [0, 12, 12, 0, 12, 4, 8], "!": [4, 4, 4, 4, 4, 0, 4],
  "?": [14, 17, 1, 2, 4, 0, 4], "-": [0, 0, 0, 14, 0, 0, 0],
  "/": [1, 2, 2, 4, 8, 8, 16], "(": [2, 4, 8, 8, 8, 4, 2],
  ")": [8, 4, 2, 2, 2, 4, 8], "$": [4, 15, 20, 14, 5, 30, 4],
  "%": [25, 26, 2, 4, 8, 11, 19], "&": [12, 18, 20, 8, 21, 18, 13],
  "+": [0, 4, 4, 31, 4, 4, 0], "=": [0, 0, 31, 0, 31, 0, 0],
  "*": [0, 21, 14, 31, 14, 21, 0], "'": [4, 4, 8, 0, 0, 0, 0],
  '"': [10, 10, 10, 0, 0, 0, 0],
};
function glyph(ch) {
  const g = FONT[ch];
  if (!g) throw new Error("missing glyph for " + JSON.stringify(ch));
  return g;
}
function textW(s, scale, gap) {
  return s.length * (5 * scale + gap) - gap;
}
function drawText(x, y, s, scale, c, opts) {
  const o = opts || {};
  const gap = o.gap === undefined ? scale : o.gap;
  const bold = !!o.bold;
  let cx = x;
  if (o.align === "center") cx = x - Math.floor(textW(s, scale, gap) / 2);
  if (o.align === "right") cx = x - textW(s, scale, gap);
  if (cx < 0 || cx + textW(s, scale, gap) > W)
    throw new Error("text overflows canvas: " + JSON.stringify(s));
  for (const ch of s) {
    const g = glyph(ch);
    for (let r = 0; r < 7; r++)
      for (let b = 0; b < 5; b++)
        if (g[r] & (16 >> b)) {
          rect(cx + b * scale, y + r * scale, scale, scale, c);
          if (bold) rect(cx + b * scale + scale, y + r * scale, scale, scale, c);
        }
    cx += 5 * scale + gap;
  }
}
// Greedy word wrap; returns lines, throws if any line exceeds maxChars.
function wrap(s, maxChars) {
  const words = s.split(" ");
  const lines = [];
  let cur = "";
  for (const w of words) {
    const next = cur ? cur + " " + w : w;
    if (next.length <= maxChars) cur = next;
    else {
      if (cur) lines.push(cur);
      cur = w;
    }
  }
  if (cur) lines.push(cur);
  for (const l of lines)
    if (l.length > maxChars) throw new Error("unwrappable line: " + l);
  return lines;
}

// ---- PNG encoder (filter 0, zlib level 9, fixed CRC table) ----
const CRC_TABLE = (() => {
  const t = new Int32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c;
  }
  return t;
})();
function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 255] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function pngChunk(type, data) {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, "ascii");
  data.copy(out, 8);
  out.writeUInt32BE(crc32(Buffer.concat([Buffer.from(type, "ascii"), data])), 8 + data.length);
  return out;
}
function encodePNG() {
  const raw = Buffer.alloc(H * (1 + W * 3));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 3)] = 0;
    Buffer.from(img.buffer, y * W * 3, W * 3).copy(raw, y * (1 + W * 3) + 1);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0);
  ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // RGB
  const idat = deflateSync(raw, { level: 9 });
  const png = Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    pngChunk("IHDR", ihdr),
    pngChunk("IDAT", idat),
    pngChunk("IEND", Buffer.alloc(0)),
  ]);
  return png;
}

// ---- Status badges: OFFICIAL = authority's own word,
// CONFIRMED = 2+ outlets, REPORTED = one source's account,
// CLAIM = one side, unverified. ----
const BADGE_FILL = { OFFICIAL: BLUE, CONFIRMED: GREEN, REPORTED: AMBER, CLAIM: RED };
function badgeW(status) {
  return textW(status, 2, 2) + 6;
}
function drawBadge(xRight, y, status) {
  const w = badgeW(status);
  const x = xRight - w;
  rect(x, y, w, 14, BADGE_FILL[status]);
  drawText(x + 3, y, status, 2, status === "REPORTED" ? INK : PAPER, { gap: 2 });
  return x;
}

// ---- World map: equirectangular, 280x100, 0.778 px/deg both axes ----
// (aspect 2.80 = 360 / 128.6 deg of latitude shown — aspect-correct.)
const MAP_X = 12, MAP_Y = 690, MAP_W = 280, MAP_H = 100;
const PXD = MAP_W / 360; // 0.778 px per degree — see lonToX/latToY below
const LAT_TOP = 75; // 100 / 0.778 = 128.6 deg of latitude shown
function lonToX(lon) { return MAP_X + (lon + 180) * PXD; }
function latToY(lat) { return MAP_Y + (LAT_TOP - lat) * PXD; }
function inPoly(px, py, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0], yi = poly[i][1];
    const xj = poly[j][0], yj = poly[j][1];
    if (yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi)
      inside = !inside;
  }
  return inside;
}

// Simplified continent outlines, [lon, lat] polygons.
const LAND_POLYS = [
  [[-168, 66], [-160, 58], [-152, 60], [-140, 60], [-132, 54], [-126, 49], [-124, 42], [-120, 34], [-114, 29], [-108, 24], [-102, 19], [-96, 16], [-92, 15], [-87, 13], [-83, 9], [-79, 9], [-81, 13], [-85, 16], [-88, 18], [-90, 21], [-87, 21], [-90, 19], [-95, 19], [-97, 24], [-93, 30], [-89, 30], [-84, 30], [-81, 25], [-80, 32], [-76, 35], [-75, 38], [-73, 41], [-69, 44], [-65, 44], [-60, 47], [-55, 52], [-60, 55], [-64, 58], [-67, 55], [-68, 58], [-72, 62], [-78, 62], [-84, 66], [-90, 66], [-94, 68], [-100, 68], [-110, 68], [-120, 69], [-130, 70], [-140, 70], [-150, 70], [-158, 71], [-165, 68], [-168, 66]],
  [[-58, 64], [-52, 60], [-45, 60], [-40, 64], [-32, 68], [-25, 70], [-22, 74], [-30, 78], [-40, 80], [-52, 80], [-58, 76], [-62, 70], [-58, 64]],
  [[-79, 9], [-77, 4], [-80, -3], [-81, -6], [-77, -12], [-73, -18], [-70, -22], [-70, -28], [-71, -33], [-72, -38], [-73, -44], [-74, -50], [-70, -54], [-66, -55], [-68, -50], [-65, -45], [-62, -40], [-58, -34], [-52, -32], [-48, -27], [-42, -23], [-39, -17], [-35, -9], [-35, -6], [-39, -3], [-43, -2], [-48, 0], [-52, 4], [-56, 6], [-60, 8], [-64, 10], [-68, 11], [-72, 12], [-76, 10], [-79, 9]],
  [[-6, 35], [-10, 31], [-14, 28], [-17, 21], [-17, 15], [-15, 11], [-13, 8], [-8, 5], [-4, 5], [0, 6], [6, 4], [9, 4], [9, -1], [12, -5], [13, -10], [12, -16], [13, -21], [15, -27], [18, -33], [24, -34], [28, -33], [32, -28], [35, -24], [38, -18], [40, -15], [40, -10], [42, -4], [46, -2], [51, 2], [51, 10], [48, 11], [44, 11], [41, 13], [39, 16], [38, 19], [36, 22], [34, 27], [32, 31], [28, 31], [24, 32], [20, 32], [15, 32], [11, 33], [10, 37], [6, 37], [0, 36], [-6, 35]],
  [[-10, 36], [-9, 43], [-5, 44], [-2, 47], [-2, 49], [1, 51], [4, 53], [7, 54], [8, 57], [10, 58], [7, 59], [5, 60], [6, 62], [11, 64], [14, 66], [18, 69], [23, 70], [28, 71], [32, 70], [36, 68], [42, 68], [48, 68], [54, 68], [60, 69], [66, 69], [70, 72], [76, 72], [82, 73], [88, 74], [94, 75], [100, 76], [106, 76], [112, 74], [118, 73], [124, 72], [130, 71], [136, 71], [142, 72], [148, 71], [154, 70], [160, 69], [166, 66], [170, 66], [174, 65], [178, 65], [178, 62], [174, 60], [168, 60], [162, 59], [158, 56], [162, 52], [156, 51], [150, 59], [146, 59], [142, 55], [140, 50], [141, 45], [140, 40], [137, 42], [133, 43], [130, 42], [127, 40], [126, 38], [123, 38], [121, 35], [121, 31], [120, 28], [118, 25], [114, 22], [110, 21], [108, 18], [106, 11], [104, 9], [101, 7], [99, 9], [98, 12], [97, 16], [94, 17], [92, 21], [90, 22], [87, 21], [84, 19], [80, 15], [78, 8], [76, 10], [74, 14], [72, 20], [69, 22], [66, 25], [63, 25], [60, 25], [57, 26], [54, 26], [51, 28], [49, 30], [47, 30], [44, 29], [42, 28], [40, 24], [39, 21], [38, 19], [36, 24], [35, 28], [34, 31], [36, 36], [33, 36], [30, 36], [27, 37], [25, 37], [23, 36], [22, 37], [20, 40], [18, 40], [16, 40], [14, 42], [12, 44], [9, 44], [6, 43], [3, 43], [0, 43], [-2, 44], [-5, 43], [-9, 43], [-10, 36]],
  [[113, -22], [114, -28], [115, -33], [118, -35], [123, -33], [128, -32], [132, -32], [135, -35], [138, -35], [140, -38], [145, -38], [149, -37], [152, -33], [153, -28], [151, -24], [148, -20], [145, -17], [142, -14], [142, -11], [138, -12], [136, -14], [133, -12], [131, -12], [128, -14], [125, -15], [122, -17], [119, -20], [116, -21], [113, -22]],
  [[44, -16], [47, -15], [50, -16], [49, -20], [47, -24], [45, -25], [43, -22], [43, -19], [44, -16]],
  [[-5, 50], [-3, 53], [-5, 56], [-4, 58], [-2, 57], [0, 54], [0, 52], [-2, 51], [-4, 50], [-5, 50]],
  [[130, 31], [132, 33], [134, 34], [136, 35], [138, 35], [139, 37], [140, 39], [141, 41], [143, 42], [145, 44], [143, 44], [141, 42], [140, 39], [138, 36], [135, 34], [132, 32], [130, 31]],
  [[95, 5], [98, 3], [100, 1], [102, -1], [104, -3], [106, -5], [105, -6], [102, -4], [99, -1], [96, 2], [95, 5]],
  [[109, 1], [111, 3], [114, 4], [117, 3], [118, 1], [117, -2], [115, -4], [112, -3], [110, 0], [109, 1]],
  [[131, -1], [134, -2], [137, -3], [140, -4], [143, -5], [146, -6], [147, -8], [144, -8], [141, -7], [138, -5], [135, -3], [132, -2], [131, -1]],
  [[105, -6], [108, -7], [111, -7], [114, -8], [113, -8], [110, -8], [107, -7], [105, -6]],
  [[167, -45], [169, -43], [171, -41], [173, -40], [175, -38], [177, -38], [175, -40], [173, -42], [171, -44], [169, -46], [167, -45]],
  [[-18, 63], [-15, 64], [-14, 66], [-18, 66], [-22, 65], [-22, 64], [-18, 63]],
  [[80, 9], [81, 7], [80, 6], [79, 8], [80, 9]],
];

// ---- Icons: small rect-drawn pictures, one per grid card ----
function starburst(x, y, r, c) {
  rect(x - r, y - 1, 2 * r + 1, 3, c);
  rect(x - 1, y - r, 3, 2 * r + 1, c);
  for (let d = -r; d <= r; d++) {
    setPx(x + d, y + d, c); setPx(x + d, y + d + 1, c);
    setPx(x + d, y - d, c); setPx(x + d, y - d + 1, c);
  }
}
function drawIcon(kind, ix, iy) {
  const B = [30, 34, 40];
  if (kind === "chip") {
    rect(ix + 6, iy + 6, 22, 22, [28, 68, 128]);
    rect(ix + 12, iy + 12, 10, 10, PAPER);
    rect(ix + 15, iy + 15, 4, 4, [28, 68, 128]);
    for (let i = 0; i < 3; i++) {
      rect(ix + 11 + i * 7, iy + 2, 3, 4, B);
      rect(ix + 11 + i * 7, iy + 28, 3, 4, B);
      rect(ix + 2, iy + 11 + i * 7, 4, 3, B);
      rect(ix + 28, iy + 11 + i * 7, 4, 3, B);
    }
  } else if (kind === "ballot") {
    rect(ix + 6, iy + 6, 22, 22, PAPER);
    frame(ix + 6, iy + 6, 22, 22, 2, B);
    rect(ix + 4, iy + 3, 26, 4, [150, 40, 32]);
    for (let d = 0; d < 10; d++) {
      setPx(ix + 11 + d, iy + 11 + d, RED); setPx(ix + 12 + d, iy + 11 + d, RED);
      setPx(ix + 21 - d, iy + 11 + d, RED); setPx(ix + 22 - d, iy + 11 + d, RED);
    }
  } else if (kind === "chess") {
    for (let r = 0; r < 4; r++)
      for (let c2 = 0; c2 < 4; c2++)
        if ((r + c2) % 2 === 0) rect(ix + 3 + c2 * 7, iy + 2 + r * 7, 7, 7, INK);
    frame(ix + 3, iy + 2, 28, 28, 2, B);
    rect(ix + 12, iy + 9, 10, 3, [220, 180, 60]);
    rect(ix + 14, iy + 12, 6, 10, [220, 180, 60]);
  } else if (kind === "rain") {
    rect(ix + 8, iy + 6, 18, 8, [96, 120, 140]);
    rect(ix + 4, iy + 11, 26, 7, [96, 120, 140]);
    disc(ix + 11, iy + 10, 5, [120, 142, 160]);
    disc(ix + 23, iy + 10, 5, [120, 142, 160]);
    for (let i = 0; i < 3; i++) rect(ix + 9 + i * 8, iy + 21 + (i % 2) * 3, 3, 7, [40, 90, 160]);
  } else if (kind === "cross") {
    rect(ix + 14, iy + 3, 6, 28, [178, 34, 28]);
    rect(ix + 4, iy + 11, 26, 7, [178, 34, 28]);
    frame(ix + 2, iy + 1, 30, 32, 2, B);
  } else if (kind === "train") {
    rect(ix + 6, iy + 6, 22, 18, [150, 40, 32]);
    rect(ix + 4, iy + 24, 26, 3, B);
    for (let i = 0; i < 3; i++) rect(ix + 9 + i * 7, iy + 10, 4, 6, [220, 235, 245]);
    disc(ix + 11, iy + 29, 2, INK);
    disc(ix + 23, iy + 29, 2, INK);
    rect(ix + 14, iy + 1, 6, 5, [150, 40, 32]);
  } else if (kind === "bank") {
    rect(ix + 4, iy + 8, 26, 3, [36, 84, 140]);
    rect(ix + 10, iy + 5, 14, 3, [36, 84, 140]);
    rect(ix + 15, iy + 2, 4, 3, [36, 84, 140]);
    for (let i = 0; i < 3; i++) rect(ix + 7 + i * 9, iy + 13, 3, 13, [36, 84, 140]);
    rect(ix + 4, iy + 26, 26, 3, [36, 84, 140]);
  } else if (kind === "flag") {
    rect(ix + 8, iy + 3, 2, 28, B);
    rect(ix + 10, iy + 4, 18, 10, [40, 76, 150]);
    rect(ix + 10, iy + 14, 13, 3, [220, 220, 220]);
    rect(ix + 6, iy + 31, 7, 2, B);
  } else if (kind === "burst") {
    starburst(ix + 17, iy + 17, 11, [232, 164, 32]);
    starburst(ix + 17, iy + 17, 6, [200, 90, 20]);
    disc(ix + 17, iy + 17, 3, [240, 200, 90]);
  } else if (kind === "flame") {
    rect(ix + 13, iy + 3, 7, 7, [240, 120, 20]);
    rect(ix + 10, iy + 10, 13, 8, [240, 120, 20]);
    rect(ix + 8, iy + 18, 18, 10, [220, 80, 10]);
    rect(ix + 13, iy + 20, 8, 8, [250, 200, 60]);
  } else if (kind === "star") {
    rect(ix + 15, iy + 3, 4, 7, [232, 180, 40]);
    rect(ix + 8, iy + 10, 19, 5, [232, 180, 40]);
    rect(ix + 5, iy + 15, 7, 4, [232, 180, 40]);
    rect(ix + 22, iy + 15, 7, 4, [232, 180, 40]);
    rect(ix + 10, iy + 19, 6, 10, [232, 180, 40]);
    rect(ix + 19, iy + 19, 6, 10, [232, 180, 40]);
    rect(ix + 15, iy + 16, 4, 5, [240, 210, 90]);
  } else if (kind === "raceflag") {
    rect(ix + 6, iy + 3, 2, 28, B);
    for (let r = 0; r < 3; r++)
      for (let c2 = 0; c2 < 4; c2++)
        if ((r + c2) % 2 === 0) rect(ix + 8 + c2 * 6, iy + 5 + r * 6, 6, 6, INK);
    frame(ix + 8, iy + 5, 24, 18, 2, B);
  } else if (kind === "ship") {
    rect(ix + 16, iy + 3, 2, 16, B);
    rect(ix + 18, iy + 5, 10, 8, PAPER);
    rect(ix + 6, iy + 19, 22, 5, [30, 70, 110]);
    rect(ix + 9, iy + 24, 16, 3, [30, 70, 110]);
    rect(ix + 4, iy + 27, 26, 2, [80, 140, 180]);
  } else if (kind === "chart") {
    rect(ix + 4, iy + 26, 26, 2, B);
    rect(ix + 6, iy + 14, 4, 12, [28, 68, 128]);
    rect(ix + 13, iy + 8, 4, 18, [28, 68, 128]);
    rect(ix + 20, iy + 18, 4, 8, [178, 34, 28]);
    rect(ix + 27, iy + 4, 4, 22, [178, 34, 28]);
  } else if (kind === "case") {
    rect(ix + 5, iy + 10, 24, 16, [96, 72, 40]);
    rect(ix + 12, iy + 6, 10, 4, [96, 72, 40]);
    rect(ix + 5, iy + 16, 24, 3, [60, 44, 24]);
    rect(ix + 15, iy + 16, 4, 6, [220, 180, 60]);
  } else if (kind === "volcano") {
    rect(ix + 6, iy + 18, 22, 12, [96, 70, 60]);
    rect(ix + 12, iy + 10, 10, 8, [96, 70, 60]);
    rect(ix + 14, iy + 4, 6, 6, [220, 120, 40]);
    rect(ix + 10, iy + 2, 14, 3, [180, 180, 180]);
    rect(ix + 4, iy + 30, 26, 2, [120, 120, 120]);
  } else if (kind === "gavel") {
    rect(ix + 4, iy + 6, 18, 6, [96, 72, 40]);
    rect(ix + 6, iy + 12, 14, 3, [60, 44, 24]);
    rect(ix + 12, iy + 15, 3, 14, [96, 72, 40]);
    rect(ix + 4, iy + 29, 20, 3, [96, 72, 40]);
  } else if (kind === "bars") {
    frame(ix + 4, iy + 3, 26, 28, 2, B);
    for (let i = 0; i < 4; i++) rect(ix + 8 + i * 6, iy + 3, 3, 28, B);
  } else if (kind === "plane") {
    rect(ix + 2, iy + 14, 26, 5, [40, 76, 150]);
    rect(ix + 10, iy + 8, 12, 6, [40, 76, 150]);
    rect(ix + 24, iy + 10, 8, 3, [40, 76, 150]);
    rect(ix + 6, iy + 19, 6, 8, [40, 76, 150]);
    rect(ix + 16, iy + 19, 5, 6, [40, 76, 150]);
  } else if (kind === "sun") {
    disc(ix + 17, iy + 17, 8, [240, 180, 40]);
    starburst(ix + 17, iy + 17, 14, [240, 180, 40]);
    disc(ix + 17, iy + 17, 6, [250, 210, 90]);
  }
}

// ---- Lead scenes: 324x60, one per lead story ----
function numDisc(x, y, n) {
  disc(x, y, 10, RED);
  ring(x, y, 10, PAPER);
  drawText(x, y - 7, String(n), 2, PAPER, { align: "center", gap: 1 });
}
function sceneHormuz(x, y, w, h) {
  rect(x, y, w, h, [214, 196, 160]); // dusk sky
  disc(x + w - 34, y + 12, 8, [240, 200, 120]);
  rect(x, y + 38, w, h - 38, [52, 96, 128]); // sea
  for (let i = 0; i < 5; i++) rect(x + 10 + i * 62, y + 44 + (i % 2) * 5, 34, 2, [140, 180, 205]);
  // jet, nose right, banking down
  rect(x + 96, y + 14, 52, 5, INK);
  rect(x + 148, y + 12, 10, 9, INK);
  rect(x + 108, y + 19, 8, 10, INK);
  rect(x + 128, y + 9, 6, 5, INK);
  // drone boat on the water
  rect(x + 218, y + 46, 46, 6, [220, 226, 232]);
  rect(x + 232, y + 40, 18, 6, [220, 226, 232]);
  rect(x + 240, y + 34, 3, 6, [220, 226, 232]);
  frame(x, y, w, h, 2, INK);
  numDisc(x + 14, y + 14, 1);
}
function sceneKyiv(x, y, w, h) {
  rect(x, y, w, h, [38, 52, 74]); // night blue
  rect(x, y, w, 26, [28, 40, 60]);
  disc(x + w - 30, y + 12, 7, [226, 220, 200]);
  // half-mast flag: pole left, flag lowered
  rect(x + 30, y + 8, 3, 44, [200, 204, 208]);
  rect(x + 33, y + 16, 26, 8, [40, 90, 180]);
  rect(x + 33, y + 24, 26, 8, [240, 200, 40]);
  // 13 candles in a row along the bottom
  for (let i = 0; i < 13; i++) {
    const cx = x + 78 + i * 18;
    rect(cx, y + 40, 6, 14, [232, 228, 218]);
    rect(cx + 1, y + 34, 4, 6, [240, 180, 40]);
  }
  rect(x, y + h - 6, w, 6, [20, 24, 32]);
  frame(x, y, w, h, 2, INK);
  numDisc(x + 14, y + 14, 2);
}
function scenePapua(x, y, w, h) {
  rect(x, y, w, h, SKY);
  disc(x + w - 30, y + 12, 8, AMBER);
  // hills
  rect(x, y + 34, 130, 26, [74, 120, 72]);
  rect(x + 120, y + 26, 204, 34, [56, 100, 60]);
  // houses with red roofs
  for (let i = 0; i < 4; i++) {
    const hx = x + 24 + i * 76;
    rect(hx, y + 42, 26, 14, [232, 220, 196]);
    rect(hx - 3, y + 38, 32, 5, [178, 34, 28]);
  }
  // smoke columns
  rect(x + 70, y + 18, 8, 22, [154, 160, 166]);
  rect(x + 72, y + 18, 4, 22, [200, 204, 208]);
  rect(x + 250, y + 14, 8, 26, [154, 160, 166]);
  rect(x + 252, y + 14, 4, 26, [200, 204, 208]);
  rect(x, y + h - 4, w, 4, [58, 63, 69]);
  frame(x, y, w, h, 2, INK);
  numDisc(x + 14, y + 14, 3);
}

// ---- Data: 3 leads + 12 grid + 30 list = 45 stories, 14 regions ----
// Every item was checked against real 4 Dec 2026 reporting in this
// session (web search, 6 Dec 2026 ~01:00-01:30 WIB). Sources named
// per featured story; list items cross-checked against the day's
// published summary (outlets named there) + targeted searches.
// Dropped items (wrong date / unverified) are listed in the
// DATE CHECK footer with their real dates, not hidden.

// Leads: headline <= 36 chars (2 lines scale 3), explainer <= 81
// chars (3 lines scale 2), source shown with status badge.
const LEADS = [
  {
    n: 1, scene: sceneHormuz,
    head: "US F-16 DOWN OVER HORMUZ",
    expl: "Pilot saved by drone boat. Trump: jet may have been hit. Cause unknown.",
    src: "CBS - AP", status: "REPORTED",
  },
  {
    n: 2, scene: sceneKyiv,
    head: "KYIV MOURNS 13 KILLED IN STRIKES",
    expl: "Flags at half-mast for the 13 killed in the 2-3 Dec strikes on the capital.",
    src: "KYIV CITY ADMIN", status: "OFFICIAL",
  },
  {
    n: 3, scene: scenePapua,
    head: "PAPUA RIOT TOLL RISES TO 62",
    expl: "Police raise toll to 62 dead, 69 hurt, after days of unrest in Jayapura.",
    src: "INDONESIAN POLICE", status: "OFFICIAL",
  },
];

// Grid cards: tag = place (unique), headline <= 32 chars (2 lines),
// explainer <= 57 chars (3 lines), source + status badge on every card.
const CARDS = [
  { n: 4, tag: "S. KOREA", color: [28, 68, 128], icon: "chart",
    head: "KOSPI SINKS 5.0% ON AI ROUT",
    expl: "OpenAI sales lag hits Seoul. Samsung -6.1%.",
    src: "YONHAP", status: "CONFIRMED" },
  { n: 5, tag: "USA", color: [18, 92, 96], icon: "case",
    head: "US PAYROLLS SHRINK BY 6,000",
    expl: "Payrolls -6,000 in Nov. Jobless rate 4.0%.",
    src: "BLS", status: "OFFICIAL" },
  { n: 6, tag: "INDIA", color: [36, 84, 140], icon: "bank",
    head: "RBI LIFTS REPO RATE TO 6.00%",
    expl: "Surprise half-point hike as inflation runs above target.",
    src: "RBI", status: "OFFICIAL" },
  { n: 7, tag: "SAROV", color: [96, 96, 96], icon: "burst",
    head: "BLAST AT SAROV NUCLEAR SITE",
    expl: "Five killed. Blast Thu, toll Fri. No radiation leak.",
    src: "TASS", status: "CONFIRMED" },
  { n: 8, tag: "KAMCHATKA", color: [150, 40, 32], icon: "volcano",
    head: "SHIVELUCH VOLCANO ERUPTS",
    expl: "Ash 10 km high. Aviation alert now red.",
    src: "KVERT", status: "CONFIRMED" },
  { n: 9, tag: "SEOUL", color: [84, 84, 108], icon: "gavel",
    head: "YOON TERM CUT 30 TO 23 YEARS",
    expl: "Appeals court cuts ex-president's term in drone case.",
    src: "REUTERS", status: "CONFIRMED" },
  { n: 10, tag: "MARYLAND", color: [40, 76, 150], icon: "bars",
    head: "BOLTON GETS 6 MONTHS IN JAIL",
    expl: "Ex-adviser jailed for leaking classified notes.",
    src: "WSJ - CNN", status: "CONFIRMED" },
  { n: 11, tag: "TUNISIA", color: [24, 110, 70], icon: "ship",
    head: "BOAT SINKS OFF TUNISIA, 23 DEAD",
    expl: "At least 23 dead, four children, on the route to Italy.",
    src: "REUTERS", status: "CONFIRMED" },
  { n: 12, tag: "HAVANA", color: [150, 40, 32], icon: "plane",
    head: "LEAFLETS FALL OVER HAVANA",
    expl: "Pilot and dog fly from Florida. Cuba scrambles a jet.",
    src: "AP - CNN", status: "CONFIRMED" },
  { n: 13, tag: "VIENNA", color: [196, 110, 24], icon: "flag",
    head: "AUSTRIA EXTENDS ARMY DUTY",
    expl: "Service 6 to 9 months from Jan 2027. Russia cited.",
    src: "REUTERS", status: "CONFIRMED" },
  { n: 14, tag: "GAZA", color: [96, 96, 96], icon: "rain",
    head: "RAINS FLOOD GAZA CAMPS",
    expl: "67 camps flooded, 20,000 tents hit. Disaster zones.",
    src: "GAZA - UN", status: "CONFIRMED" },
  { n: 15, tag: "SYDNEY", color: [200, 110, 20], icon: "sun",
    head: "SYDNEY SWELTERS AT 41.7C",
    expl: "First big heatwave of summer. Total fire bans declared.",
    src: "BOM", status: "CONFIRMED" },
];

// Day in numbers: [big number, label] — all verified 4 Dec figures.
const NUMBERS = [
  ["62", "PAPUA DEAD"],
  ["13", "KYIV MOURNED"],
  ["-5.0%", "KOSPI 1 DAY"],
  ["-6,000", "US JOBS NOV"],
  ["6.00%", "INDIA REPO"],
  ["41.7C", "SYDNEY PEAK"],
];

// Also-on list, 30 items, one line each: "NN HEADLINE", headline
// <= 24 chars. Every item is real 4 Dec 2026 news, checked against
// the day's published summary and targeted searches this session.
const LIST = [
  [16, "GAME 9 DRAWN, 5.5-3.5"],
  [17, "KYIV HITS 3 ARMS PLANTS"],
  [18, "PARIS SHADOW FLEET TALKS"],
  [19, "LEBANON ARMS CLASH"],
  [20, "GAZA HOSPITALS RUN DRY"],
  [21, "MONKS MARCH IN MYANMAR"],
  [22, "LIFE TERMS IN CHOI CASE"],
  [23, "KOBE SAME-SEX UNION"],
  [24, "US TROOPS CURFEW, JAPAN"],
  [25, "AI HACKS HIT CIA, FBI"],
  [26, "MAINE APPEAL REJECTED"],
  [27, "HUANG LOSES CLEARANCE"],
  [28, "TRUMP SIGNS PERMIT LAW"],
  [29, "GUNMAN HURTS 4 DEPUTIES"],
  [30, "RAJOELINA ARREST ORDER"],
  [31, "SHIPWRECK WAIT, SENEGAL"],
  [32, "CONGO FIGHTING GOES ON"],
  [33, "ITALY TRAIN STRIKE"],
  [34, "MERCOSUR SUMMIT OPENS"],
  [35, "DUTERTE IMPEACHMENT BID"],
  [36, "MALM ARRESTED IN FRANCE"],
  [37, "SPAIN TOWS TANKER WRECK"],
  [38, "CRICKET TON IN 3 FORMATS"],
  [39, "HANUKKAH CANDLE LIT"],
  [40, "FIDESZ LOSES COURT BID"],
  [41, "BEACH SOCCER FINAL SET"],
  [42, "INDIA MARKS NAVY DAY"],
  [43, "NEW HEAD FOR UZBEK PARTY"],
  [44, "GHANA MARKS FARMERS DAY"],
  [45, "JUDGE BARS REFUGEE JAIL"],
];

// Map pins: [lon, lat, numbers shown]. 13 markers carry all 15
// story numbers; Seoul (4+9) and Washington (5+10) share a city,
// drawn as a paired pin with a leader line to the true spot.
const PINS = [
  [56.5, 26.5, "1"], [30.52, 50.45, "2"], [140.7, -2.5, "3"],
  [126.97, 37.57, "4+9"], [-77.04, 38.9, "5+10"], [77.21, 28.61, "6"],
  [43.3, 54.9, "7"], [161.36, 56.65, "8"], [10.2, 36.8, "11"],
  [-82.4, 23.1, "12"], [16.37, 48.2, "13"], [34.47, 31.5, "14"],
  [151.21, -33.87, "15"],
];

// 14 regions represented across the 45 stories.
const REGIONS = [
  "NORTH AMERICA", "SOUTH AMERICA", "WESTERN EUROPE",
  "SOUTHERN EUROPE", "EASTERN EUROPE", "MIDDLE EAST",
  "WEST AFRICA", "SOUTHERN AFRICA", "SOUTH ASIA", "EAST ASIA",
  "SOUTHEAST ASIA", "OCEANIA", "CENTRAL ASIA", "CARIBBEAN",
];

// Date check: items that look like 4 Dec news but are NOT —
// excluded with their real dates. (All verified this session.)
const EXCLUDED = [
  "HUANG HEARING (3 DEC) - KIM TRAIN HOME (3 DEC UTC) - DELIMITATION (3 DEC)",
  "GUKESH GAME 7 (2 DEC) - ADB $350M (2 DEC) - NORWAY NOBEL CHIEF (2 DEC)",
  "HUNGARY ASSETS LAW (3 DEC) - UN $2.8BN APPEAL (2 DEC) - MACRON PLEA (3 DEC)",
];

// ---- Layout ----
function band(y, h, c, text, tx, scale, tc, rightText, rightScale, rightColor) {
  rect(12, y, 1000, h, c);
  if (text) drawText(tx, y + Math.floor((h - 7 * scale) / 2), text, scale, tc, { gap: scale });
  if (rightText)
    drawText(1000, y + Math.floor((h - 7 * rightScale) / 2), rightText, rightScale, rightColor, { gap: rightScale, align: "right" });
}

function drawMap() {
  rect(MAP_X, MAP_Y, MAP_W, MAP_H, OCEAN);
  for (let y = 0; y < MAP_H; y++) {
    const lat = LAT_TOP - (y + 0.5) / PXD;
    for (let x = 0; x < MAP_W; x++) {
      const lon = -180 + (x + 0.5) / PXD;
      for (const poly of LAND_POLYS) {
        if (inPoly(lon, lat, poly)) { setPx(MAP_X + x, MAP_Y + y, LAND); break; }
      }
    }
  }
  // Numbered pins. Lead stories 1-3 are red; the rest are white
  // discs with an ink ring. "4+9" / "5+10" are paired pins: two
  // stories share one city, so the second disc sits offset with
  // a leader line to the true spot.
  for (const [lon, lat, label] of PINS) {
    const cx = Math.round(lonToX(lon));
    const cy = Math.round(latToY(lat));
    const nums = label.split("+");
    const lead = nums[0] === "1" || nums[0] === "2" || nums[0] === "3";
    const fill = lead ? RED : PAPER;
    const tc = lead ? PAPER : INK;
    if (nums.length === 1) {
      disc(cx, cy, 6, fill);
      if (!lead) ring(cx, cy, 6, INK);
      drawText(cx, cy - 3, nums[0], 1, tc, { align: "center", gap: 1 });
    } else {
      rect(cx, cy - 1, 9, 2, INK);
      disc(cx, cy, 6, fill);
      if (!lead) ring(cx, cy, 6, INK);
      drawText(cx, cy - 3, nums[0], 1, tc, { align: "center", gap: 1 });
      disc(cx + 10, cy - 8, 6, fill);
      if (!lead) ring(cx + 10, cy - 8, 6, INK);
      drawText(cx + 10, cy - 11, nums[1], 1, tc, { align: "center", gap: 1 });
    }
  }
  frame(MAP_X, MAP_Y, MAP_W, MAP_H, 2, INK);
}

function main() {
  // Fit-checks: fail the run on any overflow (never ship a broken image).
  if (LEADS.length !== 3) throw new Error("must hold 3 leads");
  if (CARDS.length !== 12) throw new Error("must hold 12 grid cards");
  if (LIST.length !== 30) throw new Error("must hold 30 list items");
  if (LEADS.length + CARDS.length + LIST.length !== 45)
    throw new Error("story count must be 45");
  if (REGIONS.length !== 14) throw new Error("must hold 14 regions");
  if (PINS.length !== 13) throw new Error("must hold 13 pin markers");
  // Pin numbers must cover stories 1-15 exactly, no gaps, no dupes.
  const pinNums = [];
  for (const [, , label] of PINS)
    for (const n of label.split("+")) pinNums.push(Number(n));
  pinNums.sort((a, b) => a - b);
  for (let i = 0; i < 15; i++)
    if (pinNums[i] !== i + 1) throw new Error("pins must cover stories 1-15, got " + pinNums.join(","));
  // Lead + card text fits its box.
  for (const l of LEADS) {
    const hl = wrap(l.head, 18);
    if (hl.length > 2) throw new Error("lead head over 2 lines: " + l.head);
    const el = wrap(l.expl.toUpperCase(), 27);
    if (el.length > 3) throw new Error("lead explainer over 3 lines: " + l.expl);
    if (textW(l.src, 2, 2) + 8 + badgeW(l.status) > 316)
      throw new Error("lead source line too wide: " + l.src);
  }
  const tags = new Set();
  for (const c of CARDS) {
    if (tags.has(c.tag)) throw new Error("duplicate card tag: " + c.tag);
    tags.add(c.tag);
    const hl = wrap(c.head, 16);
    if (hl.length > 2) throw new Error("card head over 2 lines: " + c.head);
    const el = wrap(c.expl.toUpperCase(), 19);
    if (el.length > 3) throw new Error("card explainer over 3 lines: " + c.expl);
    if (textW(c.src, 2, 2) + 8 + badgeW(c.status) > 236)
      throw new Error("card source line too wide: " + c.src + " / " + c.status);
  }
  for (const [n, h] of LIST) {
    if (h.length > 24) throw new Error("list head over 24 chars: " + h);
    if (textW(n + " " + h, 2, 2) > 328) throw new Error("list item too wide: " + h);
  }
  for (const [num, label] of NUMBERS) {
    if (textW(num, 3, 3) > 140) throw new Error("number too wide: " + num);
    if (textW(label, 2, 1) > 140) throw new Error("number label too wide: " + label);
  }
  for (const l of EXCLUDED)
    if (l.length > 83) throw new Error("exclusion line over 83 chars: " + l);

  frame(0, 0, W, H, 3, INK);

  // Masthead: 4-68
  drawText(12, 8, "ONE DAY - ONE PAGE - THE WORLD IN ONE DAY", 2, INK, { gap: 2 });
  drawText(12, 26, "FRIDAY 4 DECEMBER 2026", 5, INK, { gap: 5 });
  drawText(1012, 8, "45 STORIES", 3, RED, { align: "right", gap: 3, bold: true });
  drawText(1012, 32, "14 REGIONS - 15 PICTURED", 2, INK, { align: "right", gap: 1 });
  drawText(1012, 48, "ALL DATED 4 DEC", 2, INK, { align: "right", gap: 1 });

  // Day in numbers: 70-116
  rect(12, 70, 118, 46, RED);
  drawText(18, 78, "FRIDAY IN", 2, PAPER, { gap: 2 });
  drawText(18, 94, "NUMBERS", 2, PAPER, { gap: 2 });
  NUMBERS.forEach(([num, label], i) => {
    const cx = 130 + i * 147;
    drawText(cx + 4, 74, num, 3, RED, { gap: 3, bold: true });
    drawText(cx + 4, 98, label, 2, INK, { gap: 1 });
    if (i > 0) rect(cx - 1, 74, 1, 38, SLATE);
  });

  // Leads: 120-292, three cards 324 wide
  LEADS.forEach((l, i) => {
    const lx = 12 + i * 338;
    rect(lx, 120, 324, 172, PAPER);
    frame(lx, 120, 324, 172, 2, INK);
    l.scene(lx + 2, 122, 320, 60);
    const hl = wrap(l.head, 18);
    hl.forEach((ln, li) => drawText(lx + 8, 184 + li * 21, ln, 3, INK, { gap: 3 }));
    const el = wrap(l.expl.toUpperCase(), 27);
    el.forEach((ln, li) => drawText(lx + 8, 230 + li * 15, ln, 2, INK, { gap: 2 }));
    drawText(lx + 8, 278, l.src, 2, INK, { gap: 2 });
    drawBadge(lx + 316, 278, l.status);
  });

  // Grid 4x3: rows 296, 420, 544; card 244x118
  CARDS.forEach((c, i) => {
    const gx = 12 + (i % 4) * 252;
    const gy = 296 + Math.floor(i / 4) * 124;
    rect(gx, gy, 244, 118, PAPER);
    frame(gx, gy, 244, 118, 2, INK);
    rect(gx + 2, gy + 2, 240, 16, c.color);
    drawText(gx + 8, gy + 3, c.n + " - " + c.tag, 2, PAPER, { gap: 2 });
    drawIcon(c.icon, gx + 6, gy + 20);
    const hl = wrap(c.head, 16);
    hl.forEach((ln, li) => drawText(gx + 46, gy + 20 + li * 15, ln, 2, INK, { gap: 2 }));
    const el = wrap(c.expl.toUpperCase(), 19);
    el.forEach((ln, li) => drawText(gx + 4, gy + 58 + li * 15, ln, 2, INK, { gap: 2 }));
    drawText(gx + 4, gy + 104, c.src, 2, INK, { gap: 2 });
    drawBadge(gx + 240, gy + 104, c.status);
  });

  // Map: header 672-688, map 690-790, key right of map
  band(672, 16, INK, "WHERE IT HAPPENED - 15 STORIES, 13 PINS", 24, 2, PAPER);
  drawMap();
  const kx = 304;
  const keyLines = [
    ["MAP KEY", true, INK],
    ["RED PIN = A LEAD STORY (1-3)", false, INK],
    ["NUMBER = STORY NUMBER 1-15", false, INK],
    ["13 PINS MARK 15 STORIES", false, INK],
    ["OFFICIAL = AUTHORITY WORD - CONFIRMED = 2+ OUTLETS", false, INK],
    ["REPORTED = ONE SOURCE - CLAIM = ONE SIDE", false, INK],
    ["DRAWINGS ARE ILLUSTRATIONS, NOT PHOTOS", false, SLATE],
  ];
  keyLines.forEach(([t, bold, col], i) =>
    drawText(kx, 690 + i * 15, t, 2, col, { gap: 2, bold }));

  // Also-on list: header 796-810, items 812-961, 3 cols x 10 rows
  band(796, 14, INK, "ALSO ON FRIDAY 4 DECEMBER - 16-45", 24, 2, PAPER);
  LIST.forEach(([n, h], i) => {
    const col = Math.floor(i / 10);
    const row = i % 10;
    const ix = 12 + col * 336;
    const iy = 809 + row * 15;
    drawText(ix, iy, String(n), 2, RED, { gap: 2, bold: true });
    drawText(ix + textW(n + " ", 2, 2), iy, h, 2, INK, { gap: 2 });
  });

  // Date check footer: 964-1020
  drawText(12, 960, "DATE CHECK - NOT 4 DECEMBER, SO LEFT OUT:", 2, RED, { gap: 2, bold: true });
  EXCLUDED.forEach((l, i) => drawText(12, 976 + i * 15, l, 2, INK, { gap: 2 }));

  const outDir = process.env.MAKEFUN_OUTPUT_DIR || "out";
  mkdirSync(outDir, { recursive: true });
  const png = encodePNG();
  if (png.length > 1024 * 1024) throw new Error("entry.png over 1 MiB: " + png.length);
  writeFileSync(outDir + "/entry.png", png);
  const sha = createHash("sha256").update(png).digest("hex");
  console.log("entry.png 1024x1024 " + png.length + " bytes sha256 " + sha);
  console.log("stories 45 (3 leads + 12 grid + 30 list), regions 14, pins 13 markers / 15 numbers");
}

main();
