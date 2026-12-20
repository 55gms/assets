import { trace } from "./aim.js";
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

const colors = [
  "#fff9e6",
  "#ffbf18",
  "#236cff",
  "#ff4233",
  "#9b4af0",
  "#ff7621",
  "#16b43b",
  "#94103e",
  "#11122a",
];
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
function makeTable(portrait) {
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
  const felt = c.createRadialGradient(500, 215, 40, 500, 250, 590);
  felt.addColorStop(0, "#149e82");
  felt.addColorStop(0.72, "#07816e");
  felt.addColorStop(1, "#015254");
  slab(17, 18, felt);
  for (let y = 0; y < H; y += 3) {
    for (let x = y % 6; x < W; x += 6) {
      c.fillStyle = Math.random() > 0.5 ? "#b1ffbe0b" : "#00234416";
      c.fillRect(x, y, 3, 2);
    }
  }
  c.fillStyle = "#c4ffc635";
  c.fillRect(249, 0, 2, H);
  for (const x of [250, 750]) circle(c, x, 250, 4, "#fff9bd80");

  // The club's woven lucky cat crest.
  c.save();
  c.translate(W / 2, H / 2);
  if (portrait) c.rotate(-Math.PI / 2);
  c.scale(5, 5);
  c.fillStyle = "#00474932";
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
    c.fillStyle = gradient(
      c,
      [0, -21],
      [0, 0],
      "#074353",
      "#12a78a",
      "#35c894",
      "#075756",
    );
    c.shadowColor = "#00162bd9";
    c.shadowBlur = 12;
    c.shadowOffsetY = 6;
    c.fill();
    c.shadowColor = "transparent";
    c.strokeStyle = "#032d3a";
    c.lineWidth = 2;
    c.stroke();
    c.fillStyle = "#9ffab09c";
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
  return c.canvas;
}
function makeBall(n) {
  const c = layer(2 * R, 2 * R, 4);
  c.translate(R, R);
  circle(c, 0, 0, R, "#0d1023");
  circle(c, 0, 0, R - 1);
  c.clip();
  paintFace(c, n);
  glaze(c);
  return c.canvas;
}
function paintFace(c, n) {
  const color = colors[n > 8 ? n - 8 : n];
  c.fillStyle = n > 8 ? colors[0] : color;
  c.fillRect(-R, -R, R * 2, R * 2);
  if (n > 8) {
    c.fillStyle = color;
    c.fillRect(-R, -8, R * 2, 16);
  }
  if (n) {
    circle(c, 0, 0, n >= 10 ? 8.1 : 7.2, "#fffbed");
    c.fillStyle = "#121418";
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

export const sprites = colors
  .concat(colors.slice(1, 8))
  .map((_, n) => makeBall(n));
let surface, rotated;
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
const faces = colors.concat(colors.slice(1, 8)).map((_, n) => {
  const c = layer(size, size, 1);
  c.translate(size / 2, size / 2);
  c.scale(2, 2);
  paintFace(c, n);
  return c.getImageData(0, 0, size, size).data;
});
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
    const tex = faces[b.n];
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
  if (blend < 1) c.drawImage(sprites[b.n], -R, -R, R * 2, R * 2);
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
      sprites[n],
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

function guide(c, balls, { angle, power, targets, spin, stroke = 0 }) {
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
  c.shadowColor = "#03191688";
  c.shadowOffsetY = 4;
  c.shadowBlur = 5;
  c.fillStyle = gradient(c, [0, -6], [0, 6], "#774224", "#ffe3ac", "#be8042");
  c.beginPath();
  c.moveTo(0, -4);
  c.lineTo(-490, -9);
  c.lineTo(-490, 9);
  c.lineTo(0, 4);
  c.fill();
  c.shadowColor = "transparent";
  c.fillStyle = "#1e1b34";
  c.fillRect(-490, -8, 348, 16);
  c.fillStyle = "#bd2334";
  c.fillRect(-311, -7, 138, 14);
  c.fillStyle = "#ff774b";
  c.fillRect(-311, -5, 138, 3);
  c.fillStyle = "#ffda7b";
  for (const x of [-152, -160, -330, -337, -480]) c.fillRect(x, -8, 3, 16);
  c.fillStyle = "#fff1c8";
  c.fillRect(-14, -4, 12, 8);
  c.fillStyle = "#72b1d0";
  c.fillRect(-3, -4, 4, 8);
  c.restore();
}

export function render(canvas, balls, aim, placing, portrait) {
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
  if (!surface || rotated !== portrait) {
    rotated = portrait;
    surface = makeTable(portrait);
  }
  c.drawImage(surface, 0, 0, width, height);
  c.translate(border, border);
  drawDrops(c);
  if (aim) guide(c, balls, aim);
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
