import { trace } from "./aim.js";
import { W, H, R, border, pockets, angleTo, offset } from "./table.js";

const colors = [
  "#fff9e6",
  "#ffbf18",
  "#1761d9",
  "#ed372a",
  "#8040c5",
  "#ff7621",
  "#009761",
  "#a02038",
  "#151722",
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

function makeTable() {
  const c = layer(width, height, 2);
  c.translate(border, border);
  function slab(margin, radius, fill) {
    c.beginPath();
    c.roundRect(-margin, -margin, W + margin * 2, H + margin * 2, radius);
    c.fillStyle = fill;
    c.fill();
  }
  slab(48, 43, "#281611");
  slab(
    45,
    41,
    gradient(
      c,
      [0, -45],
      [0, H + 45],
      "#ba7446",
      "#572a20",
      "#864630",
      "#3d1c19",
    ),
  );
  slab(
    41,
    38,
    gradient(
      c,
      [-40, 0],
      [W + 40, 0],
      "#43211c",
      "#854129",
      "#552619",
      "#854129",
      "#43211c",
    ),
  );
  slab(24, 24, "#321a15");
  const felt = c.createRadialGradient(480, 190, 10, 500, 250, 595);
  felt.addColorStop(0, "#229575");
  felt.addColorStop(0.76, "#11745e");
  felt.addColorStop(1, "#084839");
  slab(17, 18, felt);
  // Stipple the cloth once, outside the animation loop.
  for (let i = 0; i < 110000; i++) {
    c.fillStyle = i % 2 ? "#ffffff0c" : "#001c1c17";
    c.fillRect(Math.random() * W, Math.random() * H, 1, 1);
  }
  c.fillStyle = "#fff5cf38";
  c.fillRect(250, 0, 1, H);
  for (const x of [250, 750]) circle(c, x, 250, 4, "#fff5cf75");

  function rail(x, y, rotation, length, sideStart, sideEnd) {
    c.save();
    c.translate(x, y);
    c.rotate(rotation);
    const a = sideStart ? 24 : 33,
      b = length - (sideEnd ? 24 : 33);
    c.beginPath();
    c.moveTo(a, -21);
    c.lineTo(b, -21);
    c.lineTo(b - 9, 0);
    c.lineTo(a + 9, 0);
    c.closePath();
    c.fillStyle = gradient(
      c,
      [0, -21],
      [0, 0],
      "#092e24",
      "#158366",
      "#20a27e",
      "#0a4939",
    );
    c.shadowColor = "#001c1a99";
    c.shadowBlur = 10;
    c.shadowOffsetY = 5;
    c.fill();
    c.shadowColor = "transparent";
    c.strokeStyle = "#08332c";
    c.stroke();
    for (let i = 1; i <= 3; i++) {
      c.save();
      c.translate((i * length) / 4, -33);
      c.scale(1.5, 1);
      c.rotate(Math.PI / 4);
      c.fillStyle = "#f9db94";
      c.fillRect(-3, -3, 6, 6);
      c.restore();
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
    const brass = gradient(
      c,
      [x - 28, y - 28],
      [x + 28, y + 28],
      "#85532d",
      "#fce0a1",
      "#ac7139",
      "#ffdc90",
      "#704529",
    );
    circle(c, x, y, side ? 36 : 40, brass);
    circle(c, x, y, side ? 32 : 36, "#372524");
    circle(c, x, y, side ? 28 : 32, "#070b0e", "#654c3b");
    circle(c, x, y + 3, side ? 23 : 27, "#030608");
  }
  return c.canvas;
}

function makeBall(n) {
  const c = layer(2 * R, 2 * R, 4);
  c.translate(R, R);
  const color = colors[n > 8 ? n - 8 : n];
  circle(c, 0, 0, R, n > 8 ? colors[0] : color);
  c.clip();
  if (n > 8) {
    c.fillStyle = color;
    c.fillRect(-R, -8, R * 2, 16);
  }
  if (n) {
    circle(c, 0, 0, n >= 10 ? 7 : 6.5, "#fffbed");
    c.fillStyle = "#121418";
    c.textAlign = "center";
    c.font = "bold " + (n >= 10 ? 10 : 12) + "px Arial";
    c.fillText(n, 0, 4);
  }
  const gloss = c.createRadialGradient(-4, -6, 2, 0, 0, R);
  gloss.addColorStop(0, "#ffffff38");
  gloss.addColorStop(0.44, "#ffffff00");
  gloss.addColorStop(0.83, "#0d061533");
  gloss.addColorStop(1, "#06031499");
  circle(c, 0, 0, R, gloss);
  c.rotate(-0.45);
  c.fillStyle = "#ffffffaa";
  c.beginPath();
  c.ellipse(-1, -10, 4, 1.5, 0, 0, Math.PI * 2);
  c.fill();
  return c.canvas;
}

export const sprites = colors
  .concat(colors.slice(1, 8))
  .map((_, n) => makeBall(n));
const wood = makeTable();

function guide(c, balls, angle, power, targets) {
  const cue = balls[0];
  const { end, hit } = trace(balls, cue, angle);
  const ink = hit && !targets.includes(hit) ? "#ff927a" : "#fffce4";
  c.save();
  c.lineWidth = 2;
  c.strokeStyle = ink;
  c.setLineDash([5, 6]);
  c.beginPath();
  c.moveTo(cue.x, cue.y);
  c.lineTo(end.x, end.y);
  c.stroke();
  c.setLineDash([]);
  circle(c, end.x, end.y, R, "#ffffff26", ink);
  if (hit) {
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
  c.translate(cue.x, cue.y);
  c.rotate(angle);
  c.translate(-R - 6 - power * 0.32, 0);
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
  c.fillStyle = "#27212a";
  c.fillRect(-490, -8, 348, 16);
  c.fillStyle = "#edbe74";
  for (const x of [-152, -160, -330, -337, -480]) c.fillRect(x, -8, 3, 16);
  c.fillStyle = "#fff1c8";
  c.fillRect(-14, -4, 12, 8);
  c.fillStyle = "#72b1d0";
  c.fillRect(-3, -4, 4, 8);
  c.restore();
}

export function render(canvas, balls, aim, placing) {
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
  c.drawImage(wood, 0, 0, width, height);
  c.translate(border, border);
  if (aim) guide(c, balls, aim.angle, aim.power, aim.targets);
  for (const b of balls) {
    if (b.down) continue;
    circle(c, b.x + 1, b.y + 3, R + 1, "#011e2080");
    c.drawImage(sprites[b.n], b.x - R, b.y - R, R * 2, R * 2);
    if (!b.n && placing) {
      c.lineWidth = 3;
      circle(c, b.x, b.y, R + 6, null, "#ffe19c");
    }
  }
}
