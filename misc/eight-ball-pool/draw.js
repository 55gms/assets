import { trace } from "./aim.js";
import { KITCHEN_X } from "./league.js";
import {
  W,
  H,
  R,
  CORNER,
  SIDE,
  border,
  pockets,
  angleTo,
  offset,
} from "./table.js";

// Cosmetics draw by catalogue id. An unknown id draws its slot's default.
const BALLS = {
  "balls-classic": {
    colors: [
      "#fff9e6",
      "#ffbf18",
      "#236cff",
      "#ff4233",
      "#9b4af0",
      "#ff7621",
      "#16b43b",
      "#94103e",
      "#11122a",
    ],
  },
  // Soft sweets: pale colours, plum numbers.
  "balls-pastel": {
    colors: [
      "#fffaf0",
      "#ffe08a",
      "#9cc4ff",
      "#ff9e9e",
      "#c9a8ff",
      "#ffc49a",
      "#a5e6b5",
      "#e6a0b8",
      "#4a4560",
    ],
    ink: "#4a4560",
  },
  // Lit from inside: dark shells, bright bands and bright numbers.
  "balls-neon": {
    colors: [
      "#f8fbff",
      "#fff23a",
      "#3ad8ff",
      "#ff3a6a",
      "#c45cff",
      "#ff9a2a",
      "#3aff8a",
      "#ff3ad8",
      "#0c0a1c",
    ],
    base: "#1a1433",
    disc: "#0c0a1c",
    neon: true,
  },
  // Classic colours with a koi swimming round each ball.
  "balls-koi": {
    colors: [
      "#fff9e6",
      "#ffbf18",
      "#236cff",
      "#ff4233",
      "#9b4af0",
      "#ff7621",
      "#16b43b",
      "#94103e",
      "#11122a",
    ],
    koi: true,
  },
  // Pale polished stone with a sheen.
  "balls-moon": {
    colors: [
      "#f4f1ea",
      "#e9dca8",
      "#b9c9e6",
      "#e6b9b4",
      "#cbbfe6",
      "#ecc9a6",
      "#bfdcc6",
      "#d6b3c0",
      "#2d2b38",
    ],
    base: "#f7f5ef",
    ink: "#3a3846",
    sheen: true,
  },
};
const FELTS = {
  "felt-green": {
    cloth: ["#149e82", "#07816e", "#015254"],
    cushion: ["#074353", "#12a78a", "#35c894", "#075756"],
    edge: "#032d3a",
    nose: "#9ffab09c",
    nap: ["#b1ffbe0b", "#00234416"],
    line: "#c4ffc635",
    crest: "#00474932",
  },
  "felt-blue": {
    cloth: ["#2f86d6", "#1a64b0", "#0a3466"],
    cushion: ["#0a2a55", "#1f6fc0", "#4a9ae8", "#0b3266"],
    edge: "#061c3a",
    nose: "#bfe2ff9c",
    nap: ["#d8eeff0b", "#00103018"],
    line: "#d8eeff35",
    crest: "#06244a38",
  },
  "felt-red": {
    cloth: ["#c9473c", "#a52f2f", "#5c1422"],
    cushion: ["#4a0f1c", "#a8302e", "#d85a48", "#5a1420"],
    edge: "#3a0a14",
    nose: "#ffc8b09c",
    nap: ["#ffd8c80b", "#2a000818"],
    line: "#ffe0c835",
    crest: "#3a061438",
  },
  // The city's windows show faintly in the nap.
  "felt-night": {
    cloth: ["#26346e", "#1a2352", "#0a0f2c"],
    cushion: ["#0a0f2c", "#1e2a60", "#34448a", "#0c1236"],
    edge: "#050822",
    nose: "#a8b8ff7c",
    nap: ["#c8d0ff0a", "#00000a18"],
    line: "#c8d0ff30",
    crest: "#04081c40",
    lights: ["#ffd87a", "#ff7ab8", "#7ad8ff"],
  },
  "felt-plum": {
    cloth: ["#80409a", "#622a78", "#341040"],
    cushion: ["#2a0c36", "#6a2e80", "#9a58b0", "#34103f"],
    edge: "#200828",
    nose: "#f0c8ff8c",
    nap: ["#f0d8ff0a", "#14002018"],
    line: "#f0d8ff30",
    crest: "#22082e40",
  },
  "felt-gold": {
    cloth: ["#dcae48", "#b88a2e", "#6a4414"],
    cushion: ["#5a3a0c", "#b88a2e", "#e8c060", "#6a4414"],
    edge: "#3a2406",
    nose: "#fff4c09c",
    nap: ["#fff8d80c", "#3a200018"],
    line: "#fff4c840",
    crest: "#5a3a0a30",
  },
};
const CUES = {
  "cue-house": {
    shaft: ["#774224", "#ffe3ac", "#be8042"],
    butt: "#1e1b34",
    wrap: "#bd2334",
    stripe: "#ff774b",
    rings: "#ffda7b",
  },
  // Segmented, with dark nodes along its length.
  "cue-bamboo": {
    shaft: ["#6c6a22", "#f0e59a", "#b5ad4a"],
    butt: "#8a8a2c",
    wrap: "#5b5a1e",
    stripe: "#d8d070",
    rings: "#3c3a12",
    nodes: "#4a4614",
  },
  // A silver joint where the two pieces screw together.
  "cue-maple": {
    shaft: ["#8a5a2a", "#fff0c8", "#d8a868"],
    butt: "#3a1a12",
    wrap: "#2a2a2a",
    stripe: "#7a7a80",
    rings: "#e8e8f0",
    joint: "#e8e8f0",
  },
  "cue-neon": {
    shaft: ["#7a1a5a", "#ffb8ec", "#ff4fc8"],
    butt: "#2a0a3a",
    wrap: "#ff4fc8",
    stripe: "#ffffff",
    rings: "#7af8ff",
    glow: "#ff4fc8",
  },
  // Bone white, with a skeleton down the butt.
  "cue-fishbone": {
    shaft: ["#9a9480", "#fffbea", "#d8d2bc"],
    butt: "#d8d2bc",
    wrap: "#6a8aa0",
    stripe: "#a8c8d8",
    rings: "#8a8270",
    ribs: "#8a8270",
  },
  "cue-brass": {
    shaft: ["#7a5214", "#ffe9a0", "#d8a63a"],
    butt: "#a8741c",
    wrap: "#2a1a0a",
    stripe: "#ffd060",
    rings: "#fff3b0",
    joint: "#fff3b0",
  },
  // A gold dragon coiled down a red butt.
  "cue-dragon": {
    shaft: ["#6a1010", "#ff8a6a", "#c8282a"],
    butt: "#5a0a0a",
    wrap: "#c8282a",
    stripe: "#ffd040",
    rings: "#ffd040",
    coil: "#ffd040",
  },
  "cue-gold": {
    shaft: ["#8a5a10", "#fff6c0", "#e8b030"],
    butt: "#c08a20",
    wrap: "#fff0a0",
    stripe: "#8a5a10",
    rings: "#ffffff",
    glow: "#ffd040",
  },
};
const styleOf = (table, id, fallback) => table[id] || table[fallback];
export const drawsItem = (id) => !!(BALLS[id] || FELTS[id] || CUES[id]);

const width = W + 2 * border,
  height = H + 2 * border;

function circle(c, x, y, r, fill, stroke) {
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  if (fill) {
    c.fillStyle = fill;
    c.fill();
  }
  if (stroke) {
    c.strokeStyle = stroke;
    c.stroke();
  }
}

function gradient(c, from, to, ...colors) {
  const g = c.createLinearGradient(...from, ...to);
  colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color));
  return g;
}

function layer(w, h, scale) {
  const canvas = document.createElement("canvas");
  canvas.width = w * scale;
  canvas.height = h * scale;
  const c = canvas.getContext("2d");
  c.scale(scale, scale);
  return c;
}

// The cloth, rail inlays and pocket liners are painted once at 2x.
function makeTable(portrait, feltId, rule) {
  const felt = styleOf(FELTS, feltId, "felt-green");
  const c = layer(width, height, 2);
  c.translate(border, border);
  function slab(margin, radius, fill) {
    c.beginPath();
    c.roundRect(-margin, -margin, W + margin * 2, H + margin * 2, radius);
    c.fillStyle = fill;
    c.fill();
  }
  slab(48, 43, "#09091c");
  slab(45, 40, "#913f35");
  slab(43, 38, "#ef9650");
  slab(41, 36, "#542138");
  slab(26, 27, "#bb4e35");
  slab(23, 24, "#101429");
  const cloth = c.createRadialGradient(500, 215, 40, 500, 250, 590);
  cloth.addColorStop(0, felt.cloth[0]);
  cloth.addColorStop(0.72, felt.cloth[1]);
  cloth.addColorStop(1, felt.cloth[2]);
  slab(17, 18, cloth);
  for (let y = 0; y < H; y += 3) {
    for (let x = y % 6; x < W; x += 6) {
      c.fillStyle = Math.random() > 0.5 ? felt.nap[0] : felt.nap[1];
      c.fillRect(x, y, 3, 2);
    }
  }
  // Rooftop Night: the city's lit windows, faint in the cloth.
  if (felt.lights) {
    for (let i = 0; i < 90; i++) {
      c.fillStyle = felt.lights[i % felt.lights.length] + "22";
      c.fillRect(
        Math.floor(Math.random() * 330) * 3,
        Math.floor(Math.random() * 166) * 3,
        3,
        3 + 3 * (i % 2),
      );
    }
  }
  c.fillStyle = felt.line;
  c.fillRect(249, 0, 2, H);
  for (const x of [250, 750]) circle(c, x, 250, 4, "#fff9bd80");

  // The club's woven lucky cat crest.
  c.save();
  c.translate(W / 2, H / 2);
  if (portrait) c.rotate(-Math.PI / 2);
  c.scale(5, 5);
  c.fillStyle = felt.crest;
  const crest = [
    "  ##               ##  ",
    "  # #             # #  ",
    "  #  ##  #####  ##  #  ",
    "  #    ##     ##    #  ",
    "  #                 #  ",
    "  #                 #  ",
    " #                   # ",
    " #    ##       ##    # ",
    " #   #  #     #  #   # ",
    " #                   # ",
    "####      ###      ####",
    " #         #         # ",
    "  ##    #  #  #    ##  ",
    "## #     ## ##     # ##",
    "    ##           ##    ",
    "      ###########      ",
    "         #   #         ",
    "         #####         ",
    "          ###          ",
  ];
  crest.forEach((line, y) => {
    for (let x = 0; x < line.length; x++)
      if (line[x] === "#") c.fillRect(x - 11.5, y - 9, 1, 1);
  });
  c.restore();

  function diamond(x, y, size, fill) {
    c.fillStyle = fill;
    c.beginPath();
    c.moveTo(x - size, y);
    c.lineTo(x, y - size * 0.66);
    c.lineTo(x + size, y);
    c.lineTo(x, y + size * 0.66);
    c.fill();
  }
  function rail(x, y, rotation, length, sideStart, sideEnd) {
    c.save();
    c.translate(x, y);
    c.rotate(rotation);
    const a = (sideStart ? SIDE : CORNER) - 10,
      b = length - (sideEnd ? SIDE : CORNER) + 10;
    c.fillStyle = gradient(
      c,
      [0, -41],
      [0, -26],
      "#be583d",
      "#893041",
      "#511e32",
    );
    c.fillRect(a, -41, b - a, 15);
    for (let i = a + 8; i < b - 42; i += 53) {
      c.fillStyle = "#ff984735";
      c.fillRect(i, -38, 32, 1);
      c.fillRect(i + 16, -32, 22, 1);
    }
    c.beginPath();
    c.moveTo(a, -21);
    c.lineTo(b, -21);
    c.lineTo(b - 10, 0);
    c.lineTo(a + 10, 0);
    c.closePath();
    c.fillStyle = gradient(c, [0, -21], [0, 0], ...felt.cushion);
    c.shadowColor = "#00162bd9";
    c.shadowBlur = 12;
    c.shadowOffsetY = 6;
    c.fill();
    c.shadowColor = "transparent";
    c.strokeStyle = felt.edge;
    c.lineWidth = 2;
    c.stroke();
    c.fillStyle = felt.nose;
    c.fillRect(a + 6, -13, b - a - 12, 2);
    for (let i = 1; i <= 3; i++) {
      const center = (i * length) / 4;
      diamond(center, -33, 10, "#411a37");
      diamond(center, -34, 7, "#ffd574");
      diamond(center, -35, 3, "#ffffbd");
    }
    c.restore();
  }
  for (let i = 0; i < 2; i++) {
    rail(W * i, H * i, Math.PI * i, W / 2, false, true);
    rail(W / 2, H * i, Math.PI * i, W / 2, true, false);
    rail(W * (1 - i), H * i, Math.PI * (i + 0.5), H, false, false);
  }
  for (const p of pockets) {
    const side = p.x === W / 2;
    const x = p.x + (side ? 0 : p.x ? 6 : -6),
      y = p.y + (p.y ? 6 : -6);
    const radius = side ? 35 : 40;
    const brass = gradient(
      c,
      [x - 26, y - 26],
      [x + 26, y + 26],
      "#c4602e",
      "#ffe98d",
      "#ffb449",
      "#8b3430",
      "#ffb94a",
      "#74322e",
    );
    circle(c, x, y, radius + 1, "#240f28");
    circle(c, x, y, radius, brass);
    circle(c, x, y, radius - 5, "#421931");
    circle(c, x, y, radius - 8, "#171528");
    circle(c, x, y + 3, radius - 11, "#040614");
    for (const direction of [-1, 1]) {
      circle(c, x + direction * (radius - 3), y, 1.6, "#642932");
    }
  }
  if (rule) plaque(c, rule, portrait);
  return c.canvas;
}

// The house rule, engraved on a plate on the rail nearest the player: the
// foot rail, which is the right-hand rail when the table stands upright.
function plaque(c, text, portrait) {
  c.save();
  if (portrait) {
    c.translate(W + 33.5, H / 2);
    c.rotate(-Math.PI / 2);
  } else c.translate(W / 4, H + 33.5);
  c.font = "600 12px Barlow, system-ui, sans-serif";
  const label = text.toUpperCase();
  const half = Math.min(150, c.measureText(label).width / 2 + 16);
  c.beginPath();
  c.roundRect(-half, -10, half * 2, 20, 4);
  c.fillStyle = "#1a0f22";
  c.fill();
  c.lineWidth = 2;
  c.strokeStyle = "#ffb449";
  c.stroke();
  c.fillStyle = "#ffd574";
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.fillText(label, 0, 1, half * 2 - 14);
  c.restore();
}
function makeBall(n, set) {
  const c = layer(2 * R, 2 * R, 4);
  c.translate(R, R);
  circle(c, 0, 0, R, "#0d1023");
  circle(c, 0, 0, R - 1);
  c.clip();
  paintFace(c, n, set);
  glaze(c);
  return c.canvas;
}
function paintFace(c, n, set) {
  const { colors } = set;
  const color = colors[n > 8 ? n - 8 : n];
  c.fillStyle = n > 8 ? set.base || colors[0] : color;
  c.fillRect(-R, -R, R * 2, R * 2);
  if (n > 8) {
    c.fillStyle = color;
    c.fillRect(-R, -8, R * 2, 16);
  }
  if (set.neon && n && n !== 8) {
    // A lit ring just inside the shell.
    c.lineWidth = 2;
    circle(c, 0, 0, R - 2.5, null, color + "aa");
  }
  if (set.koi && n) {
    // A small koi, orange and white, swimming under the number.
    c.fillStyle = n === 8 ? "#ff7a2a" : "#fff3e0";
    c.beginPath();
    c.ellipse(-1, 10, 6, 2.6, 0, 0, Math.PI * 2);
    c.fill();
    c.beginPath();
    c.moveTo(4, 10);
    c.lineTo(9, 7);
    c.lineTo(9, 13);
    c.fill();
    c.fillStyle = "#ff5a1a";
    c.fillRect(-4, 9, 3, 2);
  }
  if (set.sheen) {
    c.lineWidth = 1.5;
    c.beginPath();
    c.arc(0, 0, R - 3, Math.PI * 0.9, Math.PI * 1.35);
    c.strokeStyle = "#ffffff70";
    c.stroke();
  }
  if (n) {
    const neon = set.neon && n !== 8;
    circle(c, 0, 0, n >= 10 ? 8.1 : 7.2, set.disc || "#fffbed");
    c.fillStyle = neon ? color : set.ink || "#121418";
    if (set.neon && n === 8) c.fillStyle = "#f8fbff";
    c.textAlign = "center";
    c.font = "bold " + (n >= 10 ? 11 : 13) + "px Arial";
    c.fillText(n, 0, 4);
  } else {
    // Chalk marks make cue-ball rotation visible, even on a draw shot.
    for (const [x, y] of [
      [-6, 3],
      [6, 3],
      [0, -7],
    ])
      circle(c, x, y, 1.55, "#c83836");
  }
}
function glaze(c) {
  const gloss = c.createRadialGradient(-4, -6, 2, 0, 0, R);
  gloss.addColorStop(0, "#ffffff18");
  gloss.addColorStop(0.44, "#ffffff00");
  gloss.addColorStop(0.83, "#0d061533");
  gloss.addColorStop(1, "#06031499");
  circle(c, 0, 0, R, gloss);
  c.fillStyle = "#fffde4cc";
  c.fillRect(-8, -9, 3, 3);
  c.fillRect(-6, -11, 4, 2);
}

// Each ball set's sprites (the resting balls and the score panel icons) and
// faces (the texture a rolling ball turns), made the first time it is drawn.
const sets = new Map();
function ballSet(id) {
  const key = BALLS[id] ? id : "balls-classic";
  if (!sets.has(key)) {
    const set = BALLS[key];
    const numbers = Array.from({ length: 16 }, (_, n) => n);
    sets.set(key, {
      sprites: numbers.map((n) => makeBall(n, set)),
      faces: numbers.map((n) => {
        const c = layer(size, size, 1);
        c.translate(size / 2, size / 2);
        c.scale(2, 2);
        paintFace(c, n, set);
        return c.getImageData(0, 0, size, size).data;
      }),
      icons: null,
    });
  }
  return sets.get(key);
}
// Data URLs of a set's balls, for <img> icons in the score panels.
export function ballIcons(id) {
  const set = ballSet(id);
  set.icons ||= set.sprites.map((sprite) => sprite.toDataURL());
  return set.icons;
}
let current = null;
let surface, surfaceKey;
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const drops = [];
// Track two local axes per ball, rotating by its actual surface speed.
// Keep orientation out of the shared state so rendering can't affect play.
const axes = new WeakMap();
export function advanceRoll(balls, dt) {
  if (reducedMotion.matches) return;
  for (const b of balls) {
    if (b.down || !(b.rx || b.ry || b.side)) {
      axes.delete(b);
      continue;
    }
    if (!axes.has(b))
      axes.set(b, [
        [1, 0, 0],
        [0, 1, 0],
      ]);
    const speed = Math.hypot(b.rx, b.ry, b.side);
    const x = -b.ry / speed,
      y = b.rx / speed,
      z = b.side / speed;
    const angle = (speed * dt) / R,
      cos = Math.cos(angle),
      sin = Math.sin(angle);
    for (const axis of axes.get(b)) {
      const [i, j, k] = axis;
      const along = (x * i + y * j + z * k) * (1 - cos);
      axis[0] = i * cos + (y * k - z * j) * sin + x * along;
      axis[1] = j * cos + (z * i - x * k) * sin + y * along;
      axis[2] = k * cos + (x * j - y * i) * sin + z * along;
    }
  }
}

// Project the numbered face and stripe over a small sphere. All moving balls
// share one scratch canvas and the same stationary highlight.
const size = R * 4;
const scratch = layer(size, size, 1);
const pixels = scratch.createImageData(size, size);
const normals = [];
for (let j = 0; j < size; j++)
  for (let i = 0; i < size; i++) {
    const x = (2 * i + 1) / size - 1,
      y = (2 * j + 1) / size - 1;
    if (x * x + y * y <= 1)
      normals.push({
        x,
        y,
        z: Math.sqrt(1 - x * x - y * y),
        index: 4 * (j * size + i),
      });
  }
const lighting = layer(2 * R, 2 * R, 2);
lighting.translate(R, R);
glaze(lighting);
lighting.lineWidth = 1;
circle(lighting, 0, 0, R - 0.5, null, "#0d1023");

function drawBall(c, b, portrait) {
  const orientation = axes.get(b);
  const blend = orientation
    ? Math.min(1, Math.hypot(b.rx, b.ry, b.side) / 95)
    : 0;
  if (blend > 0) {
    const [u, v] = orientation;
    const tex = current.faces[b.n];
    // Flip the far-side decal so its digits never appear mirrored.
    const nx = u[1] * v[2] - u[2] * v[1],
      ny = u[2] * v[0] - u[0] * v[2],
      nz = u[0] * v[1] - u[1] * v[0];
    for (const { x, y, z, index } of normals) {
      const sign = nx * x + ny * y + nz * z < 0 ? -1 : 1;
      const i = Math.min(
        size - 1,
        Math.floor(((1 + sign * (u[0] * x + u[1] * y + u[2] * z)) * size) / 2),
      );
      const j = Math.min(
        size - 1,
        Math.floor(((1 + v[0] * x + v[1] * y + v[2] * z) * size) / 2),
      );
      const src = (j * size + i) * 4;
      pixels.data[index] = tex[src];
      pixels.data[index + 1] = tex[src + 1];
      pixels.data[index + 2] = tex[src + 2];
      pixels.data[index + 3] = 255;
    }
    scratch.putImageData(pixels, 0, 0);
    c.drawImage(scratch.canvas, -R, -R, R * 2, R * 2);
    c.drawImage(lighting.canvas, -R, -R, R * 2, R * 2);
    c.globalAlpha = 1 - blend;
  }
  // Return to the readable, upright number as the ball comes to rest.
  if (portrait) c.rotate(-Math.PI / 2);
  if (blend < 1) c.drawImage(current.sprites[b.n], -R, -R, R * 2, R * 2);
}

export function pocketBall(ball) {
  if (reducedMotion.matches) return;
  const pocket = pockets.find(
    (p) => Math.hypot(p.x - ball.x, p.y - ball.y) <= 32,
  );
  if (pocket)
    drops.push({
      n: ball.n,
      x: ball.x,
      y: ball.y,
      pocket,
      start: performance.now(),
    });
}

export function clearDrops() {
  drops.length = 0;
}

export function hasDrops() {
  return drops.length > 0;
}

// Let the sprite fall into the pocket after physics removes the ball.
function drawDrops(c) {
  const now = performance.now();
  for (let i = drops.length - 1; i >= 0; i--) {
    const { n, x, y, pocket, start } = drops[i];
    const t = (now - start) / 260;
    if (t >= 1) {
      drops.splice(i, 1);
      continue;
    }
    const radius = R * (1 - t);
    c.save();
    c.translate(pocket.x, pocket.y);
    c.drawImage(
      current.sprites[n],
      (x - pocket.x) * (1 - t) - radius,
      (y - pocket.y) * (1 - t) - radius,
      radius * 2,
      radius * 2,
    );
    c.globalAlpha = 1 - t;
    c.fillStyle = n ? "#ffdc64" : "#ff7666";
    for (let j = 0; j < 8; j++) {
      c.rotate(Math.PI / 4);
      c.fillRect(30 + t * 26, -2, 9, 4);
    }
    c.restore();
  }
}

function guide(c, balls, { angle, power, targets, spin, stroke = 0 }, cueId) {
  const cue = balls[0];
  const { end, hit } = trace(balls, cue, angle);
  const wrong = hit && !targets.includes(hit);
  const ink = wrong ? "#ff6359" : "#fffce4";
  c.save();
  c.lineWidth = 2.5;
  c.strokeStyle = ink;
  c.setLineDash([7, 7]);
  c.beginPath();
  c.moveTo(cue.x, cue.y);
  c.lineTo(end.x, end.y);
  c.stroke();
  c.setLineDash([]);
  circle(c, end.x, end.y, R, "#ffffff26", ink);
  if (wrong) {
    c.beginPath();
    c.moveTo(end.x - 6, end.y - 6);
    c.lineTo(end.x + 6, end.y + 6);
    c.moveTo(end.x - 6, end.y + 6);
    c.lineTo(end.x + 6, end.y - 6);
    c.stroke();
  } else if (hit) {
    const direction = angleTo(end, hit);
    const dest = offset(hit, direction, 88);
    c.beginPath();
    c.moveTo(hit.x, hit.y);
    c.lineTo(dest.x, dest.y);
    c.stroke();
    for (const turn of [-0.5, 0.5]) {
      const tip = offset(dest, direction + turn, -11);
      c.beginPath();
      c.moveTo(dest.x, dest.y);
      c.lineTo(tip.x, tip.y);
      c.stroke();
    }
  }
  c.restore();
  c.save();
  c.translate(cue.x, cue.y);
  c.rotate(angle);
  const pull = 6 + power * 0.32;
  const gap = reducedMotion.matches
    ? pull
    : (pull + 8 * Math.sin(Math.PI * stroke)) * (1 - stroke * stroke);
  c.translate(-R - gap, (spin?.side ?? 0) * 6);
  drawCue(c, cueId);
  c.restore();
}

// A cue lying along the x axis, tip at the origin, butt at x = -490.
function drawCue(c, id) {
  const style = styleOf(CUES, id, "cue-house");
  c.save();
  c.shadowColor = style.glow ? style.glow + "aa" : "#03191688";
  c.shadowOffsetY = style.glow ? 0 : 4;
  c.shadowBlur = style.glow ? 14 : 5;
  c.fillStyle = gradient(c, [0, -6], [0, 6], ...style.shaft);
  c.beginPath();
  c.moveTo(0, -4);
  c.lineTo(-490, -9);
  c.lineTo(-490, 9);
  c.lineTo(0, 4);
  c.fill();
  c.shadowColor = "transparent";
  c.fillStyle = style.butt;
  c.fillRect(-490, -8, 348, 16);
  c.fillStyle = style.wrap;
  c.fillRect(-311, -7, 138, 14);
  c.fillStyle = style.stripe;
  c.fillRect(-311, -5, 138, 3);
  if (style.nodes) {
    c.fillStyle = style.nodes;
    for (const x of [-40, -92, -142, -210, -380, -440]) c.fillRect(x, -9, 3, 18);
  }
  if (style.joint) {
    c.fillStyle = style.joint;
    c.fillRect(-148, -8, 8, 16);
    c.fillStyle = "#00000040";
    c.fillRect(-144, -8, 1, 16);
  }
  if (style.ribs) {
    // A fish skeleton: spine, ribs both ways, a tail at the butt.
    c.fillStyle = style.ribs;
    c.fillRect(-470, -1, 300, 2);
    for (let x = -460; x < -180; x += 14) {
      if (x > -320 && x < -168) continue;
      c.fillRect(x, -6, 2, 5);
      c.fillRect(x + 3, 1, 2, 5);
    }
    c.beginPath();
    c.moveTo(-478, 0);
    c.lineTo(-489, -7);
    c.lineTo(-489, 7);
    c.fill();
  }
  if (style.coil) {
    // The dragon: a gold zigzag body with a head near the joint.
    c.strokeStyle = style.coil;
    c.lineWidth = 2.5;
    c.beginPath();
    for (let x = -484, i = 0; x <= -160; x += 12, i++)
      c[i ? "lineTo" : "moveTo"](x, i % 2 ? -5 : 5);
    c.stroke();
    c.fillStyle = style.coil;
    c.fillRect(-166, -6, 10, 12);
    c.fillStyle = "#ff3a1a";
    c.fillRect(-160, -3, 3, 3);
  }
  c.fillStyle = style.rings;
  for (const x of [-152, -160, -330, -337, -480]) c.fillRect(x, -8, 3, 16);
  c.fillStyle = "#fff1c8";
  c.fillRect(-14, -4, 12, 8);
  c.fillStyle = "#72b1d0";
  c.fillRect(-3, -4, 4, 8);
  c.restore();
}

// What the rules add on top of the felt: the head string while placing
// behind it, the pocket called, the pocket the 8 must use, the shot clock.
function markings(c, view, placing, portrait) {
  if (placing && view.kitchen) {
    c.fillStyle = "#06071c66";
    c.fillRect(KITCHEN_X, 0, W - KITCHEN_X, H);
    c.save();
    c.strokeStyle = "#ffe19c";
    c.lineWidth = 3;
    c.setLineDash([10, 8]);
    c.beginPath();
    c.moveTo(KITCHEN_X, 0);
    c.lineTo(KITCHEN_X, H);
    c.stroke();
    c.restore();
  }
  const pulse = reducedMotion.matches
    ? 1
    : 0.75 + 0.25 * Math.sin(performance.now() / 160);
  if (view.choosing) {
    c.save();
    c.setLineDash([6, 6]);
    c.lineWidth = 2;
    for (const p of pockets) circle(c, p.x, p.y, 30, null, "#79efd0aa");
    c.restore();
  }
  if (Number.isInteger(view.lastPocket) && pockets[view.lastPocket]) {
    const p = pockets[view.lastPocket];
    c.lineWidth = 3;
    circle(c, p.x, p.y, 27, null, "#ff7964");
    const inward = { x: p.x + (W / 2 - p.x) * 0.06, y: p.y + (H / 2 - p.y) * 0.17 };
    circle(c, inward.x, inward.y, 9, "#11122a", "#ff7964");
    c.save();
    c.translate(inward.x, inward.y);
    if (portrait) c.rotate(-Math.PI / 2);
    c.fillStyle = "#fff3ce";
    c.font = "bold 11px Arial";
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText("8", 0, 1);
    c.restore();
  }
  if (Number.isInteger(view.call) && pockets[view.call]) {
    const p = pockets[view.call];
    c.save();
    c.globalAlpha = pulse;
    c.shadowColor = "#ffca49";
    c.shadowBlur = 16;
    c.lineWidth = 4;
    circle(c, p.x, p.y, 31, "#ffca4930", "#ffca49");
    c.restore();
  }
  if (typeof view.clock === "number") {
    // The clock drains along the far rail from both ends toward the middle.
    const left = Math.max(0, Math.min(1, view.clock));
    const fill = left > 0.4 ? "#79efd0" : left > 0.2 ? "#ffca49" : "#ff7964";
    // The far rail is the top one, or the left one with the table upright.
    // Two halves, either side of the middle (the side pocket when level),
    // each emptying toward the middle.
    const long = portrait ? H : W;
    const gap = portrait ? 6 : 46;
    const half = long / 2 - gap - CORNER - 10;
    const bar = (from, length, inset) =>
      portrait
        ? c.fillRect(-38 + inset, from, 8 - 2 * inset, length)
        : c.fillRect(from, -38 + inset, length, 8 - 2 * inset);
    for (const side of [0, 1]) {
      const start = side ? long / 2 + gap : CORNER + 10;
      c.fillStyle = "#0b0a1c";
      bar(start, half, 0);
      c.fillStyle = fill;
      bar(side ? start : start + half * (1 - left), half * left, 1);
    }
  }
}

// view: { felt, balls, cue, rule, kitchen, call, choosing, lastPocket, clock }
export function render(canvas, balls, aim, placing, portrait, view = {}) {
  current = ballSet(view.balls);
  const c = canvas.getContext("2d");
  const scale = Math.min(
    2,
    Math.max(1, (canvas.clientWidth * devicePixelRatio) / width),
  );
  if (canvas.width !== Math.round(width * scale)) {
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
  }
  c.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
  c.clearRect(0, 0, width, height);
  const key = [portrait, view.felt, view.rule].join("|");
  if (!surface || surfaceKey !== key) {
    surfaceKey = key;
    surface = makeTable(portrait, view.felt, view.rule);
  }
  c.drawImage(surface, 0, 0, width, height);
  c.translate(border, border);
  markings(c, view, placing, portrait);
  drawDrops(c);
  if (aim) guide(c, balls, aim, view.cue);
  for (const b of balls) {
    if (b.down) continue;
    circle(c, b.x + 1, b.y + 3, R + 1, "#011e2080");
    c.save();
    c.translate(b.x, b.y);
    drawBall(c, b, portrait);
    c.restore();
    if (!b.n && placing) {
      c.lineWidth = 3;
      circle(c, b.x, b.y, R + 6, null, "#ffe19c");
    }
  }
}

// Shop previews, drawn from the same styles as the table: a cue on felt, a
// corner of cloth with its cushion, or three balls of a set. Returns false
// for ids this slot doesn't draw (cats and titles are HTML).
export function preview(canvas, id, slot = id.split("-")[0]) {
  const w = 160,
    h = 90;
  const ratio = Math.min(2, devicePixelRatio || 1);
  canvas.width = w * ratio;
  canvas.height = h * ratio;
  const c = canvas.getContext("2d");
  c.setTransform(ratio, 0, 0, ratio, 0, 0);
  c.clearRect(0, 0, w, h);
  const cloth = (feltId) => {
    const felt = styleOf(FELTS, feltId, "felt-green");
    const g = c.createRadialGradient(w / 2, h / 2, 6, w / 2, h / 2, w * 0.7);
    felt.cloth.forEach((color, i) => g.addColorStop(i / 2, color));
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    return felt;
  };
  if (slot === "felt") {
    const felt = cloth(id);
    if (felt.lights)
      for (let i = 0; i < 18; i++) {
        c.fillStyle = felt.lights[i % 3] + "40";
        c.fillRect((i * 37) % w, (i * 23) % (h - 20) + 16, 3, 3);
      }
    c.fillStyle = gradient(c, [0, 0], [0, 16], ...felt.cushion);
    c.fillRect(0, 0, w, 16);
    c.fillStyle = felt.nose;
    c.fillRect(0, 11, w, 1.5);
    c.fillStyle = "#913f35";
    c.fillRect(0, 0, w, 5);
    // A side pocket in the middle of the rail.
    circle(c, w / 2, 4, 15, "#ffb449");
    circle(c, w / 2, 4, 11, "#040614");
    return true;
  }
  if (slot === "balls") {
    cloth("felt-green");
    const set = ballSet(id);
    [1, 8, 11].forEach((n, i) => {
      c.drawImage(set.sprites[n], w / 2 - 57 + i * 40, h / 2 - 17, 34, 34);
    });
    return true;
  }
  if (slot === "cue") {
    cloth("felt-green");
    c.save();
    // Centred on the card: the cue runs from x -490 (butt) to 0 (tip).
    c.translate(w / 2, h / 2);
    c.rotate(-0.24);
    c.scale(0.28, 0.28);
    c.translate(245, 0);
    drawCue(c, id);
    c.restore();
    return true;
  }
  return false;
}
