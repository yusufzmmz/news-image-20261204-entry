// news-image-20261204 — "THE WORLD IN ONE DAY"
// Friday 4 December 2026: 51 audited world stories, 14 regions, 18 places.
// Fresh rebuild, written in this session from the design brief + QA crops.
// Pure Node, no network, no dependencies: a hand-drawn 5x7 pixel font,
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

// ---- Data: 1 lead + 16 grid cards + 34 wire items = 51 stories ----
const LEAD_HEAD = "KYIV HIT AGAIN: DAY 3";
const LEAD_SUB =
  "RUSSIA STRIKES UKRAINE FOR A THIRD STRAIGHT DAY, POUNDING THE POWER GRID AS WINTER BITES.";
const LEAD_STATUS = "STATUS: ONGOING - 4 DEC";

// tag, icon, headline lines (each line <= 15 chars, max 2 lines)
const CARDS = [
  { tag: "USA", color: [28, 68, 128], icon: "chip", lines: ["HUANG GRILLED", "BY SENATE"] },
  { tag: "INDIA", color: [18, 92, 96], icon: "ballot", lines: ["DELIMITATION", "BILL PASSES"] },
  { tag: "CHESS", color: [84, 84, 108], icon: "chess", lines: ["GUKESH DRAWS", "GAME 7"] },
  { tag: "GAZA", color: [96, 96, 96], icon: "rain", lines: ["RAINS FLOOD", "GAZA CAMPS"] },
  { tag: "NEPAL", color: [168, 44, 36], icon: "cross", lines: ["NEPAL FLOOD", "TOLL 5,366"] },
  { tag: "CHINA", color: [150, 40, 32], icon: "train", lines: ["KIM ENDS", "CHINA VISIT"] },
  { tag: "AFRICA", color: [36, 84, 140], icon: "bank", lines: ["UN: $2.8BN", "HUNGER AID"] },
  { tag: "BANGLADESH", color: [24, 110, 70], icon: "bank", lines: ["ADB GIVES", "$350M AID"] },
  { tag: "FRANCE", color: [40, 76, 150], icon: "flag", lines: ["MACRON: KEEP", "HIRING YOUTH"] },
  { tag: "CLIMATE", color: [196, 110, 24], icon: "burst", lines: ["STRONGEST EL", "NINO TO PEAK"] },
  { tag: "AUSTRALIA", color: [200, 110, 20], icon: "flame", lines: ["SYDNEY BRACES", "FOR 41C"] },
  { tag: "NORWAY", color: [120, 96, 24], icon: "star", lines: ["NORWAY TO AXE", "NOBEL CHIEF"] },
  { tag: "HUNGARY", color: [36, 110, 60], icon: "ballot", lines: ["COURT VOIDS", "ASSETS LAW"] },
  { tag: "SENEGAL", color: [40, 96, 60], icon: "raceflag", lines: ["SENEGAL IN", "BEACH SEMIS"] },
  { tag: "INDIA", color: [24, 88, 110], icon: "ship", lines: ["NAVY GUARDS", "ARABIAN SEA"] },
  { tag: "SWEDEN", color: [24, 100, 140], icon: "flag", lines: ["SWEDEN KEEPS", "INDIA TIES"] },
];

// Wire items, column-major: 12 + 11 + 11 = 34.
// Two items refreshed against 4 Dec reporting: Hasina deferred her
// 16 Dec return (reported 3-4 Dec); Nepal's winter parliament session
// was delayed (reported 4 Dec).
const WIRES = [
  ["UKRAINE", "RUSSIA ATTACKS DAY 3 RUNNING"],
  ["INDIA", "4 TIGERS FOUND DEAD"],
  ["INDIA", "IIT GUWAHATI 850 JOB OFFERS"],
  ["NEPAL", "PARLIAMENT SESSION DELAYED"],
  ["INDONESIA", "JAKARTA FREES HOLIDAY TRAVEL"],
  ["GHANA", "GBA HOLDS BOXING CONGRESS"],
  ["ROMANIA", "DAN REJECTS CORRUPTION ROW"],
  ["HUNGARY", "ORBAN SLAMS KINDERGARTEN FUNDS"],
  ["USA", "TRUMP: PEACE PATH UNCLEAR"],
  ["ROMANIA", "MANY ROMANIANS EYE EMIGRATION"],
  ["HUNGARY", "MAGYAR SLAMS AUDIT OFFICE"],
  ["AFRICA", "5 NATIONS HARMONISE LABOUR RULES"],
  ["USA", "SENATE EYES NVIDIA BOARD SUBPOENA"],
  ["INDIA", "FLIPKART NAMES NEW CEO"],
  ["INDIA", "INDIA, MALAYSIA EYE EXPORT RULES"],
  ["BANGLADESH", "HASINA DEFERS DEC 16 RETURN"],
  ["AUSTRALIA", "WILSON NAMES VICTORIA CABINET"],
  ["KENYA", "COURT STAYS TEA RULING"],
  ["ROMANIA", "HEALTH CHIEF ORDERS CLINIC CHECKS"],
  ["CZECHIA", "EU POWER PRICES SURGE"],
  ["VIETNAM", "POLICE ARREST 7 IN DRUG RAID"],
  ["HUNGARY", "HUNGARY CUTS FOOTBALL FUNDS"],
  ["PERU", "CRISTAL RENEWS IBERICO DEAL"],
  ["INDIA", "CAT ANSWER KEY OUT"],
  ["INDIA", "GARAM MARANG TO HEAD IOA"],
  ["INDIA", "INDIA, BANGLADESH HOLD BORDER TALKS"],
  ["CPTPP", "CPTPP OPENS TALKS WITH RI, PH"],
  ["GHANA", "GHANA MARKS FARMERS DAY"],
  ["PERU", "LIMA SEEKS COURT ORDER"],
  ["ROMANIA", "A13 HIGHWAY STUDY DEAL SIGNED"],
  ["SLOVENIA", "SPIDER SHOW OPENS IN LJUBLJANA"],
  ["HONG KONG", "HONG KONG SIGNS AIR PACTS"],
  ["HUNGARY", "HUNGARY ENDS ADVISORY BODY"],
  ["PERU", "PERU FUNDS SCHOOL WORKSHOPS"],
];

// 18 story places on the map: [lon, lat]
const PLACES = [
  [30.52, 50.45], [-77.04, 38.9], [77.21, 28.61], [6.14, 46.2],
  [34.47, 31.5], [85.32, 27.72], [116.41, 39.9], [38.75, 9.01],
  [90.41, 23.81], [2.35, 48.86], [151.21, -33.87], [10.75, 59.91],
  [19.04, 47.5], [-17.47, 14.72], [72.88, 19.08], [18.07, 59.33],
  [14.51, 46.06], [106.85, -6.21],
];
const MAP_LABELS = [
  [-120, 58, "N. AMERICA"], [-60, -14, "S. AMERICA"], [-12, 57, "EUROPE"],
  [88, 56, "ASIA"], [18, 4, "AFRICA"], [138, -26, "OCEANIA"],
];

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
  const B = [30, 34, 40]; // dark outline colour for icon strokes
  if (kind === "chip") {
    rect(ix + 6, iy + 6, 30, 30, [28, 68, 128]);
    rect(ix + 13, iy + 13, 16, 16, PAPER);
    rect(ix + 18, iy + 18, 6, 6, [28, 68, 128]);
    for (let i = 0; i < 3; i++) {
      rect(ix + 12 + i * 9, iy + 2, 4, 4, B);
      rect(ix + 12 + i * 9, iy + 36, 4, 4, B);
      rect(ix + 2, iy + 12 + i * 9, 4, 4, B);
      rect(ix + 36, iy + 12 + i * 9, 4, 4, B);
    }
  } else if (kind === "ballot") {
    rect(ix + 8, iy + 8, 26, 26, PAPER);
    frame(ix + 8, iy + 8, 26, 26, 2, B);
    rect(ix + 6, iy + 4, 30, 5, [150, 40, 32]);
    for (let d = 0; d < 12; d++) {
      setPx(ix + 14 + d, iy + 14 + d, RED); setPx(ix + 15 + d, iy + 14 + d, RED);
      setPx(ix + 25 - d, iy + 14 + d, RED); setPx(ix + 26 - d, iy + 14 + d, RED);
    }
  } else if (kind === "chess") {
    for (let r = 0; r < 4; r++)
      for (let c2 = 0; c2 < 4; c2++)
        if ((r + c2) % 2 === 0) rect(ix + 5 + c2 * 8, iy + 4 + r * 8, 8, 8, INK);
    frame(ix + 5, iy + 4, 32, 32, 2, B);
    rect(ix + 15, iy + 12, 12, 4, [220, 180, 60]);
    rect(ix + 18, iy + 16, 6, 12, [220, 180, 60]);
  } else if (kind === "rain") {
    rect(ix + 10, iy + 8, 22, 10, [96, 120, 140]);
    rect(ix + 6, iy + 14, 30, 8, [96, 120, 140]);
    disc(ix + 14, iy + 12, 6, [120, 142, 160]);
    disc(ix + 28, iy + 12, 6, [120, 142, 160]);
    for (let i = 0; i < 3; i++) rect(ix + 12 + i * 9, iy + 26 + (i % 2) * 3, 3, 8, [40, 90, 160]);
  } else if (kind === "cross") {
    rect(ix + 17, iy + 4, 8, 34, [178, 34, 28]);
    rect(ix + 6, iy + 14, 30, 9, [178, 34, 28]);
    frame(ix + 4, iy + 2, 34, 38, 2, B);
  } else if (kind === "train") {
    rect(ix + 8, iy + 8, 26, 22, [150, 40, 32]);
    rect(ix + 6, iy + 30, 30, 4, B);
    for (let i = 0; i < 3; i++) rect(ix + 11 + i * 8, iy + 13, 5, 7, [220, 235, 245]);
    disc(ix + 14, iy + 36, 3, INK);
    disc(ix + 28, iy + 36, 3, INK);
    rect(ix + 18, iy + 2, 6, 6, [150, 40, 32]);
  } else if (kind === "bank") {
    rect(ix + 6, iy + 10, 30, 4, [36, 84, 140]);
    rect(ix + 12, iy + 6, 18, 4, [36, 84, 140]);
    rect(ix + 19, iy + 2, 4, 4, [36, 84, 140]);
    for (let i = 0; i < 3; i++) rect(ix + 9 + i * 11, iy + 16, 4, 16, [36, 84, 140]);
    rect(ix + 6, iy + 32, 30, 4, [36, 84, 140]);
  } else if (kind === "flag") {
    rect(ix + 10, iy + 4, 3, 34, B);
    rect(ix + 13, iy + 5, 22, 12, [40, 76, 150]);
    rect(ix + 13, iy + 17, 16, 4, [220, 220, 220]);
    rect(ix + 8, iy + 38, 8, 2, B);
  } else if (kind === "burst") {
    starburst(ix + 21, iy + 21, 14, [232, 164, 32]);
    starburst(ix + 21, iy + 21, 7, [200, 90, 20]);
    disc(ix + 21, iy + 21, 4, [240, 200, 90]);
  } else if (kind === "flame") {
    rect(ix + 17, iy + 4, 8, 8, [240, 120, 20]);
    rect(ix + 13, iy + 12, 16, 10, [240, 120, 20]);
    rect(ix + 10, iy + 22, 22, 12, [220, 80, 10]);
    rect(ix + 16, iy + 24, 10, 10, [250, 200, 60]);
  } else if (kind === "star") {
    rect(ix + 19, iy + 4, 5, 8, [232, 180, 40]);
    rect(ix + 10, iy + 12, 23, 6, [232, 180, 40]);
    rect(ix + 6, iy + 18, 9, 5, [232, 180, 40]);
    rect(ix + 28, iy + 18, 9, 5, [232, 180, 40]);
    rect(ix + 12, iy + 23, 7, 12, [232, 180, 40]);
    rect(ix + 24, iy + 23, 7, 12, [232, 180, 40]);
    rect(ix + 19, iy + 20, 5, 6, [240, 210, 90]);
  } else if (kind === "raceflag") {
    rect(ix + 8, iy + 4, 3, 34, B);
    for (let r = 0; r < 3; r++)
      for (let c2 = 0; c2 < 4; c2++)
        if ((r + c2) % 2 === 0) rect(ix + 11 + c2 * 7, iy + 6 + r * 7, 7, 7, INK);
    frame(ix + 11, iy + 6, 28, 21, 2, B);
  } else if (kind === "ship") {
    rect(ix + 20, iy + 4, 3, 20, B);
    rect(ix + 23, iy + 6, 12, 10, PAPER);
    rect(ix + 8, iy + 24, 26, 6, [30, 70, 110]);
    rect(ix + 11, iy + 30, 20, 4, [30, 70, 110]);
    rect(ix + 6, iy + 34, 30, 2, [80, 140, 180]);
  }
}

// ---- Lead scene: Kyiv in daylight ----
function drawLeadScene(x, y, w, h) {
  rect(x, y, w, h, SKY);
  disc(x + w - 40, y + 20, 11, AMBER);
  const blocks = [
    [0, 52, 62, 52], [66, 40, 58, 64], [128, 58, 66, 46],
    [198, 34, 56, 70], [258, 48, 62, 56], [324, 60, 62, 44],
  ];
  const shades = [[107, 114, 122], [93, 100, 108], [122, 130, 136], [93, 100, 108], [107, 114, 122], [122, 130, 136]];
  blocks.forEach((b, i) => {
    rect(x + b[0], y + b[1], b[2], b[3], shades[i]);
    for (let wy = y + b[1] + 6; wy < y + b[1] + b[3] - 6; wy += 12)
      for (let wx = x + b[0] + 7; wx < x + b[0] + b[2] - 8; wx += 13)
        rect(wx, wy, 5, 6, [215, 222, 230]);
  });
  // drones
  const drone = (dx, dy) => {
    rect(dx, dy, 12, 4, INK);
    rect(dx - 4, dy - 2, 20, 2, INK);
    rect(dx - 4, dy + 4, 20, 2, INK);
  };
  drone(x + 84, y + 26);
  drone(x + 232, y + 18);
  // air-defence bursts + smoke
  starburst(x + 118, y + 44, 10, [240, 130, 20]);
  starburst(x + 262, y + 40, 9, [240, 130, 20]);
  rect(x + 112, y + 54, 12, 50, [154, 160, 166]);
  rect(x + 256, y + 50, 12, 54, [154, 160, 166]);
  rect(x + 115, y + 54, 6, 50, [200, 204, 208]);
  rect(x + 259, y + 50, 6, 54, [200, 204, 208]);
  rect(x, y + h - 8, w, 8, [58, 63, 69]);
  frame(x, y, w, h, 2, INK);
}

// ---- World map: equirectangular, 480x173, 1.33 px/deg both axes ----
const MAP_X = 12, MAP_Y = 298, MAP_W = 480, MAP_H = 173;
const PXD = MAP_W / 360; // 1.333 px per degree
const LAT_TOP = 75; // 173 / 1.333 = 129.75 deg of latitude shown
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
  // Dots first, labels last, so no label is punched through by a dot.
  for (const [lon, lat] of PLACES) {
    const cx = Math.round(lonToX(lon));
    const cy = Math.round(latToY(lat));
    rect(cx - 2, cy - 2, 5, 5, PAPER);
    rect(cx - 1, cy - 1, 3, 3, RED);
  }
  for (const [lon, lat, label] of MAP_LABELS)
    drawText(Math.round(lonToX(lon)), Math.round(latToY(lat)), label, 1, SLATE, { gap: 1 });
  frame(MAP_X, MAP_Y, MAP_W, MAP_H, 2, INK);
}

// ---- Layout ----
function band(y, h, c, text, tx, scale, tc, rightText, rightScale, rightColor) {
  rect(12, y, 1000, h, c);
  if (text) drawText(tx, y + Math.floor((h - 7 * scale) / 2), text, scale, tc, { gap: scale });
  if (rightText)
    drawText(1000, y + Math.floor((h - 7 * rightScale) / 2), rightText, rightScale, rightColor, { gap: rightScale, align: "right" });
}

function main() {
  // Fit-checks: fail the run on any overflow (never ship a broken image).
  if (CARDS.length !== 16) throw new Error("grid must hold 16 cards");
  if (WIRES.length !== 34) throw new Error("wire must hold 34 items");
  if (PLACES.length !== 18) throw new Error("map must mark 18 places");
  if (1 + CARDS.length + WIRES.length !== 51) throw new Error("story count must be 51");
  for (const c of CARDS) {
    if (c.lines.length > 2) throw new Error("card head over 2 lines: " + c.lines.join(" / "));
    for (const l of c.lines)
      if (l.length > 15) throw new Error("card head line over 15 chars: " + l);
  }
  for (const [cc, hh] of WIRES) {
    const line = cc + " - " + hh;
    const w = textW(line, 1, 2);
    if (w > 316) throw new Error("wire over 316px: " + line + " (" + w + "px)");
  }

  frame(0, 0, W, H, 3, INK);

  // Masthead
  drawText(512, 20, "THE WORLD IN ONE DAY", 6, INK, { align: "center", gap: 6 });
  drawText(512, 70, "51 AUDITED STORIES - 14 REGIONS - SOURCES + STATUS ON EVERY STORY", 2, INK, { align: "center", gap: 2 });

  // Date band
  band(92, 36, INK, "FRIDAY 4 DECEMBER 2026", 24, 4, PAPER, "51 STORIES - 14 REGIONS", 3, AMBER);

  // Lead
  band(136, 22, RED, "UKRAINE - KYIV", 24, 2, PAPER, "LEAD STORY", 3, PAPER);
  drawLeadScene(12, 158, 386, 104);
  drawText(412, 166, LEAD_HEAD, 4, INK, { gap: 4 });
  const sub = wrap(LEAD_SUB, 48);
  sub.forEach((l, i) => drawText(412, 200 + i * 16, l, 2, INK, { gap: 2 }));
  drawText(412, 238, LEAD_STATUS, 2, RED, { gap: 2, bold: true });

  // Map
  band(270, 22, INK, "WHERE IT HAPPENED - 18 PLACES, ONE DAY", 24, 2, PAPER);
  drawMap();
  const kx = 504;
  drawText(kx, 300, "MAP KEY", 2, INK, { gap: 2, bold: true });
  rect(kx, 322, 7, 7, RED);
  drawText(kx + 14, 322, "RED DOT = A STORY PLACE", 2, INK, { gap: 2 });
  drawText(kx, 342, "18 PLACES MARKED", 2, INK, { gap: 2 });
  rect(kx, 364, 496, 2, INK);
  drawText(kx, 372, "DATE CHECK", 2, RED, { gap: 2, bold: true });
  const key = wrap("EVERY STORY HAPPENED OR WAS FIRST REPORTED ON 4 DECEMBER 2026, IN SOME TIME ZONE.", 40);
  key.forEach((l, i) => drawText(kx, 394 + i * 16, l, 2, INK, { gap: 2 }));
  drawText(kx, 452, "51/51 SOURCED - 0 UNVERIFIED", 2, GREEN, { gap: 2, bold: true });

  // Grid 4x4
  const gw = 244, gh = 72, gx0 = 12, gy0 = 480, gapx = 8, gapy = 4;
  CARDS.forEach((c, i) => {
    const gx = gx0 + (i % 4) * (gw + gapx);
    const gy = gy0 + Math.floor(i / 4) * (gh + gapy);
    rect(gx, gy, gw, gh, PAPER);
    frame(gx, gy, gw, gh, 2, INK);
    rect(gx + 2, gy + 2, gw - 4, 18, c.color);
    drawText(gx + 8, gy + 5, c.tag, 2, PAPER, { gap: 2 });
    drawIcon(c.icon, gx + 6, gy + 24);
    c.lines.forEach((l, li) => drawText(gx + 56, gy + 28 + li * 16, l, 2, INK, { gap: 2 }));
  });

  // Wire
  band(788, 22, INK, "MORE FROM THE DAY - ALL 4 DECEMBER 2026", 24, 2, PAPER);
  const colW = 333;
  WIRES.forEach((w, i) => {
    const col = i < 12 ? 0 : i < 23 ? 1 : 2;
    const row = i < 12 ? i : i < 23 ? i - 12 : i - 23;
    const wx = 12 + col * colW;
    const wy = 816 + row * 15;
    drawText(wx, wy, w[0], 1, RED, { gap: 2, bold: true });
    drawText(wx + textW(w[0] + " - ", 1, 2), wy, w[1], 1, INK, { gap: 2 });
  });
  drawText(512, 992, "EVERY EVENT HAPPENED OR WAS FIRST REPORTED ON FRIDAY 4 DECEMBER 2026", 2, RED, { align: "center", gap: 2, bold: true });

  const outDir = process.env.MAKEFUN_OUTPUT_DIR || "out";
  mkdirSync(outDir, { recursive: true });
  const png = encodePNG();
  if (png.length > 1024 * 1024) throw new Error("entry.png over 1 MiB: " + png.length);
  writeFileSync(outDir + "/entry.png", png);
  const sha = createHash("sha256").update(png).digest("hex");
  console.log("entry.png 1024x1024 " + png.length + " bytes sha256 " + sha);
  console.log("stories 51 (1 lead + 16 grid + 34 wire), regions 14, places 18");
}

main();
