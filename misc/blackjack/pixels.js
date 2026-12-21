// Every picture in the game is drawn here, pixel by pixel, on small
// canvases the page scales up with image-rendering: pixelated.

// Each row is a five-bit scanline. The title and deck share the same lettering.
const letters = {
  A: [14, 31, 27, 27, 31, 27, 27],
  B: [30, 27, 27, 30, 27, 27, 30],
  C: [15, 31, 24, 24, 24, 31, 15],
  J: [15, 15, 6, 6, 6, 30, 12],
  K: [27, 27, 30, 28, 30, 27, 27],
  L: [24, 24, 24, 24, 24, 31, 31],
  O: [14, 31, 27, 27, 27, 31, 14],
  P: [30, 27, 27, 30, 24, 24, 24],
  Q: [14, 27, 27, 27, 27, 30, 15],
  S: [15, 31, 24, 14, 3, 31, 30],
  T: [31, 31, 4, 4, 4, 4, 4],
  0: [14, 17, 17, 17, 17, 17, 14],
  1: [4, 12, 4, 4, 4, 4, 14],
  2: [14, 17, 1, 2, 4, 8, 31],
  3: [30, 1, 1, 14, 1, 1, 30],
  4: [2, 6, 10, 18, 31, 2, 2],
  5: [31, 16, 16, 30, 1, 1, 30],
  6: [14, 16, 16, 30, 17, 17, 14],
  7: [31, 1, 2, 4, 8, 8, 8],
  8: [14, 17, 17, 14, 17, 17, 14],
  9: [14, 17, 17, 15, 1, 1, 14],
  " ": [],
};
const ink = "#0b102e",
  white = "#fff8da",
  gold = "#ffcf56",
  red = "#ed405d";

function surface(w, h) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  function box(x, y, width, height, color) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, width, height);
  }
  function text(str, x, y, size, color, pad = 0) {
    for (const ch of str) {
      (letters[ch] || []).forEach((bits, row) => {
        for (let k = 0; k < 5; k++)
          if (bits & (16 >> k))
            box(
              x + k * size - pad,
              y + row * size - pad,
              size + 2 * pad,
              size + 2 * pad,
              Array.isArray(color) ? color[row] : color,
            );
      });
      x += 6 * size;
    }
  }
  function stamp(rows, x, y, color, size = 1) {
    rows.forEach((line, j) => {
      for (let i = 0; i < line.length; i++)
        if (line[i] === "#") box(x + i * size, y + j * size, size, size, color);
    });
  }
  // A filled circle, one scanline per row, so the edge stays stepped.
  function disc(cx, cy, r, color) {
    for (let y = -r; y <= r; y++) {
      const w = Math.round(Math.sqrt(r * r - y * y));
      box(cx - w, cy + y, 2 * w + 1, 1, color);
    }
  }
  return { canvas, ctx, box, text, stamp, disc };
}

// Lighter (amount > 0) or darker (amount < 0) by mixing with white or black.
function shade(hex, amount) {
  const n = parseInt(hex.slice(1), 16);
  const mix = (c) =>
    Math.round(amount > 0 ? c + (255 - c) * amount : c * (1 + amount));
  return (
    "#" +
    [n >> 16, (n >> 8) & 255, n & 255]
      .map((c) => mix(c).toString(16).padStart(2, "0"))
      .join("")
  );
}

const star = ["..#..", "..#..", "#####", ".###.", ".#.#."];
export function logo() {
  const { canvas, text, box, stamp } = surface(174, 50);
  box(34, 2, 106, 16, ink);
  box(36, 4, 102, 12, "#9a2648");
  box(36, 4, 102, 2, red);
  for (const x of [17, 141]) {
    box(x, 8, 16, 2, gold);
    box(x + 3, 12, 10, 2, "#e78146");
    stamp(star, x + 5, 1, white);
  }
  // Spaced lettering across the destination plate.
  box(40, 6, 94, 9, "#9a2648");
  [..."LAST STOP"].forEach((c, i) => text(c, 44 + i * 10, 7, 1, gold));
  const title = "BLACKJACK";
  text(title, 8, 23, 3, ink, 4);
  text(title, 8, 20, 3, ink, 3);
  text(title, 8, 23, 3, "#a8334c", 1);
  text(title, 8, 21, 3, "#ef7441", 1);
  text(title, 8, 19, 3, [
    white,
    white,
    "#ffe8a5",
    "#ffde81",
    gold,
    gold,
    "#ffac45",
  ]);
  for (const x of [8, 44, 62, 80, 134]) box(x + 3, 19, 6, 1, "#fff");
  return canvas;
}

const suits = [
  ["...#...", "..###..", ".#####.", "#######", ".#####.", "..###..", "...#..."],
  [".##.##.", "#######", "#######", "#######", ".#####.", "..###..", "...#..."],
  ["...#...", "..###..", ".#####.", "#######", "###.###", "...#...", "..###.."],
  ["..###..", "..###..", "...#...", "#######", "###.###", "...#...", "..###.."],
];

// Card backs. Each paints the 30 by 42 field inside the paper edge, from
// (3, 3). The first is what any id this file does not know gets.
const fork = ["#.#.#", "#.#.#", "#####", ".###.", "..#..", "..#..", "..#..", "..#..", "..#.."];
const knife = ["..#", ".##", "###", "###", "###", ".##", ".#.", ".#.", ".#.", ".#."];
const horn = [".....##", "#...###", "######.", "######.", "#...###", ".....##"];
const BACKS = {
  "back-star"({ box, stamp }) {
    box(3, 3, 30, 42, "#273969");
    for (let j = 5; j < 44; j += 4)
      for (let i = 5 + (j % 8 === 5 ? 0 : 2); i < 32; i += 4)
        box(i, j, 1, 1, "#6580ab");
    box(6, 12, 24, 24, ink);
    box(7, 13, 22, 22, "#b03b54");
    box(8, 14, 20, 20, ink);
    stamp(star, 10, 16, gold, 3);
  },
  // Sleepers and two rails running off the top of the card.
  "back-rail"({ box }) {
    box(3, 3, 30, 42, "#24443a");
    for (let y = 4; y < 44; y += 5) {
      box(7, y, 22, 2, "#7a4b2e");
      box(7, y, 22, 1, "#9c6a43");
    }
    for (const x of [11, 23]) {
      box(x, 3, 3, 42, "#5d6a72");
      box(x, 3, 2, 42, "#c9d3d9");
    }
    box(3, 3, 30, 1, "#183128");
  },
  // A laid place: a plate between a fork and a knife on a checked cloth.
  "back-dining"({ box, stamp, disc }) {
    box(3, 3, 30, 42, "#7a1f35");
    for (let y = 3; y < 45; y += 3)
      for (let x = 3 + ((y / 3) % 2) * 3; x < 33; x += 6)
        box(x, y, 3, 3, "#93304a");
    disc(18, 24, 8, ink);
    disc(18, 24, 7, "#f7f1e3");
    disc(18, 24, 4, "#e4dccb");
    stamp(fork, 4, 19, gold);
    stamp(knife, 29, 19, gold);
  },
  // Airmail: barber stripes round a perforated stamp with a post horn.
  "back-mail"({ box, stamp }) {
    box(3, 3, 30, 42, "#f1e6cc");
    for (let i = 0; i < 72; i += 2) {
      const color = (i / 2) % 4 < 2 ? "#c8364d" : "#2c4f9e";
      const [x, y] =
        i < 15 ? [3 + i * 2, 3] : i < 36 ? [31, 3 + (i - 15) * 2] : i < 51 ? [31 - (i - 36) * 2, 43] : [3, 43 - (i - 51) * 2];
      box(x, y, 2, 2, color);
    }
    box(9, 14, 18, 20, "#f1e6cc");
    for (let x = 9; x < 27; x += 2) {
      box(x, 14, 1, 1, ink);
      box(x, 33, 1, 1, ink);
    }
    box(11, 16, 14, 16, "#2f7a5a");
    box(12, 17, 12, 14, "#3d9a72");
    stamp(horn, 14, 21, gold);
  },
  // The Sleeper Car's window at night.
  "back-sleeper"({ box, disc }) {
    box(3, 3, 30, 42, "#2b2156");
    for (const [x, y] of [[6, 7], [27, 9], [9, 37], [25, 34], [15, 6], [29, 22], [6, 25], [20, 40]])
      box(x, y, 1, 1, "#d9ccff");
    disc(17, 23, 8, "#ffe7a3");
    disc(20, 20, 7, "#2b2156");
    box(22, 30, 2, 2, "#ffe7a3");
  },
  // Something faint in the dark, looking back.
  "back-ghost"({ box, disc }) {
    box(3, 3, 30, 42, "#121d24");
    for (let y = 6; y < 44; y += 7)
      for (let x = 4; x < 32; x++) if ((x + y) % 9 < 3) box(x, y + ((x >> 2) % 2), 1, 1, "#24404b");
    disc(18, 20, 8, "#9cc9cf");
    box(10, 20, 17, 12, "#9cc9cf");
    for (const x of [10, 15, 20, 25]) box(x, 32, 2, 2, "#121d24");
    box(13, 18, 3, 4, "#121d24");
    box(20, 18, 3, 4, "#121d24");
    box(16, 25, 4, 2, "#121d24");
  },
  // The terminus: a gold sunburst rising off the bottom edge.
  "back-terminus"({ box, ctx }) {
    box(3, 3, 30, 42, "#14121f");
    ctx.fillStyle = "#c99a3a";
    for (let k = 0; k < 9; k++) {
      const a = Math.PI * (0.1 + (0.8 * k) / 8);
      for (let r = 6; r < 40; r += 1)
        ctx.fillRect(Math.round(18 - r * Math.cos(a)), Math.round(42 - r * Math.sin(a)), 1, 1);
    }
    box(4, 4, 28, 1, gold);
    box(4, 43, 28, 1, gold);
    box(4, 4, 1, 40, gold);
    box(31, 4, 1, 40, gold);
    box(13, 38, 10, 5, gold);
    box(14, 37, 8, 1, gold);
  },
  // A punched card ticket with the only number that matters.
  "back-ticket"({ box, text }) {
    box(3, 3, 30, 42, "#e98a3a");
    box(5, 5, 26, 38, "#f3b064");
    for (let y = 8; y < 42; y += 6) box(3, y, 2, 2, ink);
    for (let y = 11; y < 42; y += 6) box(31, y, 2, 2, ink);
    text("21", 7, 15, 2, "#7a2a1a");
    box(8, 33, 20, 1, "#7a2a1a");
    box(8, 36, 14, 1, "#7a2a1a");
  },
  // Tartan, like the blanket on every bunk.
  "back-tartan"({ box }) {
    box(3, 3, 30, 42, "#1f4a33");
    for (let i = 3; i < 45; i += 8) box(3, i, 30, 3, "#2c2c5a");
    for (let i = 5; i < 33; i += 8) box(i, 3, 3, 42, "#2c2c5a");
    for (let i = 4; i < 45; i += 8) box(3, i, 30, 1, "#c8364d");
    for (let i = 6; i < 33; i += 8) box(i, 3, 1, 42, "#c8364d");
    for (let i = 9; i < 45; i += 16) box(3, i, 30, 1, "#e6c04a");
  },
  // A driving wheel off an old engine.
  "back-steam"({ box, disc }) {
    box(3, 3, 30, 42, "#3a2a22");
    disc(18, 24, 12, ink);
    disc(18, 24, 11, "#b8402e");
    disc(18, 24, 8, "#3a2a22");
    for (let k = 0; k < 8; k++) {
      const a = (k * Math.PI) / 4;
      for (let r = 2; r < 9; r++)
        box(Math.round(18 + r * Math.cos(a)), Math.round(24 + r * Math.sin(a)), 1, 1, "#b8402e");
    }
    disc(18, 24, 2, gold);
    box(6, 40, 24, 2, "#6b4a3a");
  },
  // Red velvet with gold studs, like the curtains in the express.
  "back-velvet"({ box, stamp }) {
    box(3, 3, 30, 42, "#6b1428");
    for (let y = 3, row = 0; y < 45; y += 6, row++)
      for (let x = 3 + (row % 2) * 5; x < 33; x += 10) {
        box(x + 2, y, 1, 1, "#8c2640");
        box(x + 1, y + 1, 3, 1, "#8c2640");
        box(x + 2, y + 2, 1, 1, gold);
      }
    stamp(["..#..", ".###.", "#####", ".###.", "..#.."], 13, 19, gold, 2);
  },
};
const backDrawn = (id) => id in BACKS;

export function playingCard(c, back = "back-star") {
  const api = surface(36, 50);
  const { canvas, box, text, stamp } = api;
  canvas.className = "card";
  canvas.setAttribute("role", "img");
  // Clipped paper corners and a two-pixel bottom edge.
  box(2, 0, 32, 50, ink);
  box(0, 2, 36, 46, ink);
  box(2, 1, 32, 47, white);
  box(1, 2, 34, 45, white);
  box(2, 47, 32, 2, "#c0a691");
  if (c === null) {
    canvas.setAttribute("aria-label", "Face down");
    (BACKS[back] || BACKS["back-star"])(api);
    return canvas;
  }
  const suit = Math.floor(c / 13),
    rank = "A 2 3 4 5 6 7 8 9 10 J Q K".split(" ")[c % 13];
  const color = suit < 2 ? "#ce2547" : ink;
  canvas.setAttribute(
    "aria-label",
    rank + " of " + ["diamonds", "hearts", "spades", "clubs"][suit],
  );
  text(rank, 3, 3, 1, color);
  stamp(suits[suit], 3, 11, color);
  stamp(suits[suit], 11, 18, color, 2);
  text(rank, rank === "10" ? 22 : 27, 39, 1, color);
  if ("JQK".includes(rank))
    stamp(["#..#..#", "#######", ".#####."], 15, 13, "#df8937");
  return canvas;
}

// The hosts share one rig: a round body in a coat, a hat, two mittens.
// Each brings its own colours, hat and one thing about the face.
const capHats = {
  ollie: {
    crown: "#273d76", hi: "#536ba5", hi2: "#8296c8", dark: "#182855",
    band: red, bandHi: "#ff8d72", trim: gold, visor: "#273d76",
    visorEdge: "#526397", visorHi: "#96bce6", badge: [star, gold, "#b3592d"],
  },
  pell: {
    crown: "#244a38", hi: "#3d6b52", hi2: "#5e8b70", dark: "#173326",
    band: "#7c2a3a", bandHi: "#a8495a", trim: "#d9a441", visor: "#1b1f2a",
    visorEdge: "#3a4152", visorHi: "#5a6478", badge: [horn, "#d9a441", "#7a5418"],
  },
  ghost: {
    crown: "#4a5670", hi: "#6d7a96", hi2: "#8d99b4", dark: "#323b52",
    band: "#5d6b84", bandHi: "#8796ae", trim: "#a9b6c6", visor: "#3a4560",
    visorEdge: "#56627d", visorHi: "#bfe6e8", badge: [star, "#a9b6c6", "#56627d"],
  },
  stationmaster: {
    crown: "#1a1d33", hi: "#34385a", hi2: "#4d5380", dark: "#0e1022",
    band: "#232744", bandHi: "#232744", trim: gold, visor: "#0e1022",
    visorEdge: "#e0a93a", visorHi: "#4d5380", braid: true,
    badge: [["#.###.#", "##...##", ".#.#.#.", "##...##", "#.###.#"], gold, "#8a5a1a"],
  },
};
const HOSTS = {
  ollie: { body: "#96bce6", light: "#d4efff", belly: "#fffef1", eyes: "round" },
  marguerite: { body: "#f0a487", light: "#ffd8c4", belly: "#fff4e8", eyes: "round", hat: "toque" },
  pell: { body: "#9fc3a0", light: "#d6ecd0", belly: "#fbfbef", eyes: "round" },
  dot: { body: "#b2a1df", light: "#e1d8fa", belly: "#fdf8ff", eyes: "droop", hat: "nightcap" },
  ghost: { body: "#a9d8dc", light: "#e2f8fa", belly: "#f7ffff", eyes: "hollow", alpha: 0.72 },
  stationmaster: { body: "#8da2c0", light: "#c9d6ea", belly: "#f4f1e6", eyes: "brow" },
};
export const HOST_IDS = Object.keys(HOSTS);

export function host(id, menu = false) {
  const look = HOSTS[id] || HOSTS.ollie;
  const cap = capHats[id] || capHats.ollie;
  const { canvas, ctx, box, stamp, disc } = surface(64, 64);
  function bands(y, rows, color) {
    for (const [x, h] of rows) {
      box(x, y, 64 - x * 2, h, color);
      y += h;
    }
  }
  function capHat() {
    bands(3, [[23, 1], [16, 2], [11, 2], [7, 3], [5, 6], [7, 3], [10, 3], [12, 5], [15, 2], [20, 2]], ink);
    bands(5, [[23, 1], [16, 2], [11, 2], [8, 3], [7, 4], [9, 2], [12, 3]], cap.crown);
    box(16, 7, 25, 2, cap.hi);
    box(11, 9, 12, 2, cap.hi);
    box(9, 11, 5, 2, cap.hi2);
    box(39, 10, 12, 7, cap.dark);
    box(51, 12, 5, 4, cap.dark);
    box(12, 17, 40, 5, ink);
    box(14, 18, 36, 3, cap.band);
    box(14, 18, 24, 1, cap.bandHi);
    box(14, 22, 36, 1, cap.trim);
    if (cap.braid) {
      // Gold braid twisted along the band, as the stationmaster's has.
      for (let x = 14; x < 50; x += 3) {
        box(x, 18 + (x % 2), 2, 1, gold);
        box(x + 1, 19 + ((x + 1) % 2), 1, 1, "#b77d23");
      }
      box(14, 20, 36, 1, gold);
    }
    box(17, 24, 30, 2, cap.visor);
    box(21, 26, 22, 1, cap.visorEdge);
    box(16, 24, 10, 1, cap.visorHi);
    const [mark, color, under] = cap.badge;
    const w = mark[0].length;
    const x = 32 - w;
    stamp(mark, x, 10, under, 2);
    stamp(mark, x, 9, color, 2);
    for (const bx of [13, 48]) box(bx, 18, 3, 3, cap.trim);
  }
  function toque() {
    const puffs = [[21, 9, 6], [32, 7, 7], [43, 9, 6]];
    for (const [x, y, r] of puffs) disc(x, y, r + 1, ink);
    for (const [x, y, r] of puffs) disc(x, y, r, "#dcd6e6");
    for (const [x, y, r] of puffs) disc(x - 1, y - 1, r - 1, "#fbfaf4");
    box(12, 13, 40, 10, ink);
    box(13, 14, 38, 8, "#fbfaf4");
    for (let x = 17; x < 50; x += 5) box(x, 15, 1, 5, "#dcd6e6");
    box(13, 20, 38, 2, "#dcd6e6");
  }
  function nightcap(t) {
    // The tail droops off one side and swings a little with the train.
    const sway = calm ? 0 : [0, 0, 1, 1, 1, 0, 0, -1][t % 8];
    for (let i = 0; i < 9; i++) box(40 + i * 2, 6 + i * 2 + (i > 4 ? sway : 0), 8 - (i >> 1), 5, ink);
    for (let i = 0; i < 9; i++) box(41 + i * 2, 7 + i * 2 + (i > 4 ? sway : 0), 6 - (i >> 1), 3, i % 3 ? "#3c4b8f" : "#e9e6ff");
    disc(58, 27 + sway, 4, ink);
    disc(58, 27 + sway, 3, "#fbf7ff");
    bands(6, [[21, 2], [16, 3], [13, 4], [11, 6]], ink);
    bands(7, [[22, 2], [17, 3], [14, 4], [12, 5]], "#3c4b8f");
    for (const y of [10, 15]) box(15, y, 34, 2, "#e9e6ff");
    box(9, 19, 46, 6, ink);
    box(10, 20, 44, 4, "#f4f0ff");
    for (let x = 11; x < 53; x += 4) box(x, 23, 2, 1, "#cfc8ec");
  }
  let calm = false;
  function frame(t, mood, still = false) {
    calm = still;
    ctx.clearRect(0, 0, 64, 64);
    ctx.globalAlpha = look.alpha || 1;
    const blink = t % 32 === 29,
      bob = [0, 0, -1, -2, -2, -1, 0, 1][t % 8];
    ctx.save();
    ctx.translate(0, bob);
    bands(16, [[19, 3], [15, 4], [12, 5], [10, 8], [9, 10], [8, 7], [6, 3], [8, 2], [12, 2]], ink);
    bands(18, [[20, 3], [16, 4], [14, 4], [12, 8], [11, 10], [10, 6], [9, 3], [13, 2]], look.body);
    bands(22, [[18, 3], [15, 4], [13, 13], [14, 6], [16, 4], [20, 3]], look.light);
    box(14, 29, 31, 13, look.belly);
    box(16, 42, 26, 6, look.belly);
    box(19, 48, 18, 3, look.belly);
    box(12, 34, 2, 9, look.belly);
    ctx.save();
    ctx.translate(0, bob < 0 ? -1 : 0);
    if (look.hat === "toque") toque();
    else if (look.hat === "nightcap") nightcap(t);
    else capHat();
    ctx.restore();
    face(t, mood, blink);
    if (menu) {
      // A pair of cards tucked under the mittens.
      ctx.save();
      ctx.translate(18, 48);
      ctx.rotate(-0.22);
      box(0, 0, 15, 21, ink);
      box(1, 1, 13, 19, white);
      stamp(suits[1], 4, 3, red);
      ctx.restore();
      ctx.save();
      ctx.translate(31, 46);
      ctx.rotate(0.18);
      box(0, 0, 15, 21, ink);
      box(1, 1, 13, 19, white);
      stamp(suits[2], 4, 3, ink);
      ctx.restore();
    }
    for (const x of [10, 42]) {
      const y = 47 + (mood === 1 ? -6 : 0) + (x === 42 ? bob : 0);
      box(x, y + 2, 12, 8, ink);
      box(x + 2, y, 8, 12, ink);
      box(x + 2, y + 2, 8, 8, look.body);
      box(x + 2, y + 2, 8, 6, look.belly);
    }
    if (id === "ghost")
      // No feet: the hem frays into the dark.
      for (const x of [12, 22, 32, 42, 50]) ctx.clearRect(x, 57, 5, 8);
    ctx.restore();
    if (id === "dot" && !calm && t % 48 > 20) {
      // A Z drifting up off the nightcap.
      const k = (t % 48) - 20;
      ctx.globalAlpha = Math.max(0, 1 - k / 28);
      stamp(["####", "..#.", ".#..", "####"], 52, 12 - (k >> 2), "#e9e6ff");
    }
    ctx.globalAlpha = 1;
  }
  function face(t, mood, blink) {
    const eye = look.eyes;
    for (const x of [20, 38]) {
      if (eye === "hollow") {
        // Two holes, deeper when it is surprised.
        const h = mood === 1 ? 9 : mood === 2 ? 4 : 7;
        box(x, 36 - (h >> 1), 5, h, ink);
        box(x + 1, 35 - (h >> 1), 3, h + 2, ink);
        if (mood !== 2) box(x + 2, 36, 1, 1, "#7fd6ff");
        continue;
      }
      if (blink) box(x, 36, 5, 2, ink);
      else if (mood === 2) stamp([".###.", "##.##", "#...#"], x, 34, ink);
      else {
        const h = mood === 1 ? 10 : 7;
        box(x, 32, 5, h - 2, ink);
        box(x + 1, 31, 3, h, ink);
        box(x + 1, 32, 2, 2, "white");
        if (mood === 1) box(x + 2, 37, 2, 2, look.body);
      }
      if (eye === "droop" && !blink && mood !== 2) {
        // Heavy lids: Dot is never more than half awake.
        const lid = mood === 1 ? 2 : 4;
        box(x, 30, 5, lid + 1, look.belly);
        box(x, 30 + lid, 5, 1, ink);
      }
      if (eye === "brow") {
        box(x - 2, 28, 9, 2, "#e8ebf0");
        box(x - 1, 30, 7, 1, "#aab1bf");
      }
    }
    if (id !== "ghost") {
      const cheek = id === "marguerite" ? 7 : 6;
      box(21 - cheek, 39, cheek, 2, "#ff9c9a");
      box(42, 39, cheek, 2, "#ff9c9a");
    }
    if (mood === 1) box(29, 40, 5, 5, ink);
    else if (mood === 2 || t % 16 === 5) {
      box(28, 39, 8, 5, ink);
      box(30, 43, 4, 2, red);
    } else stamp(["#.....#", ".#####."], 28, 39, ink);
    if (id === "pell") {
      // A waxed handlebar moustache.
      const tash = ["#...####.####...#", "##.#####.#####.##", ".#######.#######.", "..#####...#####.."];
      stamp(tash, 24, 36, "#5b341f");
      box(27, 37, 4, 1, "#8a5634");
      box(34, 37, 4, 1, "#8a5634");
    }
    if (id === "marguerite") {
      // The neckerchief, knotted at the front.
      box(21, 46, 22, 3, "#c8364d");
      box(25, 49, 14, 2, "#c8364d");
      box(29, 51, 6, 2, "#c8364d");
      box(29, 46, 6, 3, "#8e2038");
      box(21, 46, 22, 1, "#ef6b7d");
    }
    if (id === "stationmaster") {
      // A grey beard over the coat, with the mouth showing through.
      bands(40, [[19, 3], [17, 4], [18, 3], [20, 3], [23, 2], [27, 2]], "#d5d9e2");
      for (let y = 43; y < 56; y += 3) box(22 + (y % 2), y, 20, 1, "#b2b8c6");
      stamp(["##..........##", ".############.", "..####..####.."], 25, 38, "#e8ebf0");
      if (mood === 1) box(29, 42, 6, 3, ink);
      else box(28, 42, 8, 1, mood === 2 ? ink : "#6b5466");
    }
  }
  frame(0, 0);
  return { canvas, frame };
}
export const conductor = (menu = false) => host("ollie", menu);

// Chip sets: four denominations, smallest first. `ink` is the lettering.
const CHIPS = {
  "chips-classic": { faces: ["#26447d", "#c73457", "#137868", "#272041"], edge: "#fff8da", ink: "#fff8da" },
  "chips-brass": { faces: ["#8a5a1c", "#b47a26", "#d49b3a", "#5e3c12"], edge: "#ffeab0", ink: "#fff3cf" },
  "chips-ivory": { faces: ["#e9dfc6", "#d7c39a", "#c4a97a", "#9e8458"], edge: "#7a1f35", ink: "#3a2418" },
  "chips-jade": { faces: ["#2a8a6a", "#1d6b55", "#45ad88", "#14453a"], edge: "#e6fff2", ink: "#f2fff8" },
  "chips-ghost": { faces: ["#8fbcc4", "#6f9fab", "#b6dfe4", "#4d7480"], edge: "#f0ffff", ink: "#132630" },
  "chips-candy": { faces: ["#e2689c", "#3fa8cf", "#e9a93a", "#8a5ad8"], edge: "#fffaf0", ink: "#fffaf0" },
  "chips-midnight": { faces: ["#1d2142", "#2b305a", "#3c4274", "#0e1128"], edge: gold, ink: gold },
  "chips-ember": { faces: ["#b8402e", "#d8642a", "#8a2a2a", "#3a1a1a"], edge: "#ffd28a", ink: "#fff0d8" },
};
const chipSet = (id) => CHIPS[id] || CHIPS["chips-classic"];

// The colours for the betting chips' CSS: face, top light, bottom shadow.
export function chipStyle(id, i) {
  const set = chipSet(id);
  const face = set.faces[i % 4];
  return {
    "--face": face,
    "--top": shade(face, 0.35),
    "--bottom": shade(face, -0.45),
    "--edge": set.edge,
    color: set.ink,
  };
}

function drawChip({ disc, box }, cx, cy, r, face, edge) {
  disc(cx, cy + 1, r + 1, ink);
  disc(cx, cy, r + 1, ink);
  disc(cx, cy, r, face);
  for (let k = 0; k < 8; k++) {
    const a = (k * Math.PI) / 4;
    box(Math.round(cx + (r - 1) * Math.cos(a)), Math.round(cy + (r - 1) * Math.sin(a)), 1, 1, edge);
  }
  disc(cx, cy, Math.max(1, r - 3), shade(face, -0.3));
  disc(cx, cy, Math.max(1, r - 4), shade(face, 0.15));
}
export function chipPreview(id) {
  const api = surface(44, 22);
  const set = chipSet(id);
  set.faces.forEach((face, i) => drawChip(api, 7 + i * 10, 10 + (i % 2) * 2, 6, face, set.edge));
  return api.canvas;
}

// Felts tint the table's cloth; green is the cloth as painted.
const FELTS = {
  "felt-green": null,
  "felt-red": "#7a1830",
  "felt-burgundy": "#6a1428",
  "felt-navy": "#1c3478",
  "felt-blue": "#1d4f8a",
  "felt-plum": "#552067",
  "felt-purple": "#4a2a8a",
  "felt-ghost": "#6f7f8c",
  "felt-black": "#262630",
  "felt-midnight": "#151a3a",
  "felt-gold": "#8a6418",
  "felt-brown": "#6a3e22",
  "felt-tartan": "#2c5a3a",
};
export const feltTint = (id) => FELTS[id] ?? null;
export function feltSwatch(id) {
  const { canvas, box } = surface(40, 24);
  const base = feltTint(id) ? shade(feltTint(id), -0.25) : "#0f3b39";
  box(0, 0, 40, 24, "#4a2014");
  box(1, 1, 38, 22, "#7a3a22");
  box(3, 3, 34, 18, base);
  for (let y = 4; y < 20; y += 3)
    for (let x = 4 + (y % 2) * 2; x < 36; x += 4) box(x, y, 1, 1, shade(base, 0.12));
  for (let x = 5; x < 35; x += 3) {
    box(x, 5, 2, 1, shade(base, 0.45));
    box(x, 18, 2, 1, shade(base, 0.45));
  }
  if (id === "felt-tartan")
    for (let i = 6; i < 36; i += 8) box(i, 3, 1, 18, "#a8364a");
  return canvas;
}

// Passenger portraits, 24 by 24: a backdrop, shoulders, a head, and
// whatever makes them who they are.
function person(o) {
  return (api) => {
    const { box, disc } = api;
    box(0, 0, 24, 24, ink);
    box(1, 1, 22, 22, o.bg);
    box(3, 18, 18, 5, ink);
    box(4, 17, 16, 6, ink);
    box(4, 18, 16, 5, o.coat);
    box(5, 18, 14, 1, shade(o.coat, 0.25));
    if (o.collar) box(10, 18, 4, 5, o.collar);
    disc(12, 11, 6, ink);
    disc(12, 11, 5, o.skin);
    box(7, 13, 2, 1, shade(o.skin, -0.12));
    box(15, 13, 2, 1, shade(o.skin, -0.12));
    if (o.eyes !== false) {
      box(9, 11, 1, 2, ink);
      box(14, 11, 1, 2, ink);
    }
    box(11, 14, 2, 1, shade(o.skin, -0.35));
    o.draw?.(api, o);
  };
}
const AVATARS = {
  // A flat cap, a red scarf, an early train.
  "avatar-commuter": person({
    bg: "#3b5b8f", coat: "#2a2f4a", skin: "#f1c48e", collar: "#c8364d",
    draw({ box }) {
      box(5, 4, 14, 4, ink);
      box(6, 5, 12, 3, "#6b6f7a");
      box(6, 5, 12, 1, "#8a8f9a");
      box(13, 8, 7, 1, ink);
      box(5, 18, 14, 2, "#c8364d");
    },
  }),
  "avatar-stationmaster": person({
    bg: "#2a2440", coat: "#1a1d33", skin: "#e9b98a", collar: gold,
    draw({ box }) {
      box(5, 3, 14, 5, ink);
      box(6, 4, 12, 3, "#1a1d33");
      box(6, 6, 12, 1, gold);
      box(11, 4, 2, 2, gold);
      box(6, 8, 12, 1, ink);
      box(7, 13, 10, 5, "#d5d9e2");
      box(8, 18, 8, 1, "#d5d9e2");
      box(9, 12, 6, 1, "#e8ebf0");
      box(11, 15, 2, 1, "#8a7a8a");
    },
  }),
  "avatar-conductor": person({
    bg: "#7aa6d8", coat: "#273d76", skin: "#f6d2a8", collar: gold,
    draw({ box }) {
      box(5, 3, 14, 5, ink);
      box(6, 4, 12, 3, "#273d76");
      box(6, 6, 12, 1, red);
      box(11, 4, 2, 1, gold);
      box(6, 8, 13, 1, ink);
    },
  }),
  "avatar-chef": person({
    bg: "#e9a07c", coat: "#fbfaf4", skin: "#d99a6c", collar: "#c8364d",
    draw({ box, disc }) {
      disc(8, 4, 3, ink);
      disc(16, 4, 3, ink);
      disc(12, 3, 3, ink);
      disc(8, 4, 2, "#fbfaf4");
      disc(16, 4, 2, "#fbfaf4");
      disc(12, 3, 2, "#fbfaf4");
      box(6, 5, 12, 3, "#fbfaf4");
      box(6, 7, 12, 1, "#dcd6e6");
    },
  }),
  "avatar-postie": person({
    bg: "#9fc3a0", coat: "#244a38", skin: "#f0c8a0", collar: "#7c2a3a",
    draw({ box }) {
      box(5, 3, 14, 5, ink);
      box(6, 4, 12, 3, "#244a38");
      box(6, 6, 12, 1, "#d9a441");
      box(6, 8, 13, 1, ink);
      box(8, 13, 3, 1, "#5b341f");
      box(13, 13, 3, 1, "#5b341f");
      box(7, 12, 1, 1, "#5b341f");
      box(16, 12, 1, 1, "#5b341f");
    },
  }),
  "avatar-porter": person({
    bg: "#5a3a6a", coat: "#7a2a5a", skin: "#a8704a", collar: gold,
    draw({ box }) {
      box(7, 3, 10, 5, ink);
      box(8, 4, 8, 3, "#c8364d");
      box(8, 4, 8, 1, "#ef6b7d");
      box(8, 6, 8, 1, gold);
      for (const y of [19, 21]) box(8, y, 1, 1, gold);
    },
  }),
  "avatar-sleepy": person({
    bg: "#2b2156", coat: "#b2a1df", skin: "#f4d6c0", eyes: false,
    draw({ box }) {
      box(8, 12, 2, 1, ink);
      box(14, 12, 2, 1, ink);
      box(5, 4, 14, 4, ink);
      box(6, 5, 12, 2, "#3c4b8f");
      box(6, 7, 12, 1, "#e9e6ff");
      box(16, 3, 3, 2, ink);
      box(18, 4, 3, 3, "#3c4b8f");
      box(19, 7, 2, 2, "#fbf7ff");
    },
  }),
  "avatar-ghost"({ box, disc }) {
    box(0, 0, 24, 24, ink);
    box(1, 1, 22, 22, "#16232b");
    disc(12, 10, 7, "#2b4450");
    disc(12, 10, 6, "#cfe9ee");
    box(6, 10, 13, 10, "#cfe9ee");
    for (const x of [6, 10, 14]) box(x, 20, 2, 2, "#cfe9ee");
    box(8, 9, 2, 3, ink);
    box(14, 9, 2, 3, ink);
    box(11, 14, 2, 2, ink);
  },
  "avatar-tourist": person({
    bg: "#7ac0d8", coat: "#e8a33a", skin: "#f6c9a0", collar: "#2a8a6a",
    draw({ box }) {
      box(3, 6, 18, 2, ink);
      box(4, 6, 16, 1, "#f3e3b0");
      box(7, 3, 10, 4, ink);
      box(8, 3, 8, 3, "#f3e3b0");
      box(8, 5, 8, 1, "#c8364d");
      box(9, 13, 1, 1, "#d98a6a");
      box(14, 13, 1, 1, "#d98a6a");
      box(9, 19, 6, 4, ink);
      box(10, 20, 4, 2, "#5a6478");
      box(11, 20, 2, 2, "#9fd0ff");
    },
  }),
  "avatar-detective": person({
    bg: "#5a4a3a", coat: "#8a6a44", skin: "#efc59a", collar: "#5a3a22",
    draw({ box }) {
      box(5, 3, 14, 6, ink);
      box(6, 4, 12, 4, "#a08458");
      for (let x = 6; x < 18; x += 2) box(x, 5, 1, 1, "#7a6440");
      box(3, 8, 5, 1, ink);
      box(16, 8, 5, 1, ink);
      box(5, 1, 2, 3, "#a08458");
    },
  }),
  "avatar-grandma": person({
    bg: "#c88aa0", coat: "#6a4a7a", skin: "#f2cfb0", collar: "#e9e0f0",
    draw({ box, disc }) {
      disc(12, 4, 3, "#d5d9e2");
      box(6, 6, 12, 3, "#d5d9e2");
      box(6, 9, 2, 3, "#d5d9e2");
      box(16, 9, 2, 3, "#d5d9e2");
      box(8, 11, 3, 2, gold);
      box(13, 11, 3, 2, gold);
      box(9, 11, 1, 1, ink);
      box(14, 11, 1, 1, ink);
      box(11, 11, 2, 1, gold);
    },
  }),
  "avatar-busker": person({
    bg: "#3a6a5a", coat: "#4a3a2a", skin: "#c9875a", collar: "#e8a33a",
    draw({ box }) {
      box(6, 3, 12, 5, ink);
      box(7, 4, 10, 4, "#c8364d");
      box(7, 7, 10, 1, "#ef6b7d");
      box(11, 2, 2, 2, "#ef6b7d");
      for (let i = 0; i < 6; i++) box(5 + i * 2, 22 - i, 2, 1, "#e8a33a");
    },
  }),
  "avatar-cat"({ box, disc }) {
    box(0, 0, 24, 24, ink);
    box(1, 1, 22, 22, "#3b5b8f");
    box(4, 17, 16, 6, "#e08a3a");
    disc(12, 12, 7, ink);
    disc(12, 12, 6, "#e8963e");
    box(4, 3, 4, 6, ink);
    box(16, 3, 4, 6, ink);
    box(5, 4, 2, 4, "#e8963e");
    box(17, 4, 2, 4, "#e8963e");
    for (const y of [8, 10]) box(9, y, 6, 1, "#b8642a");
    box(8, 11, 2, 2, "#2a8a4a");
    box(14, 11, 2, 2, "#2a8a4a");
    box(8, 11, 1, 1, ink);
    box(14, 11, 1, 1, ink);
    box(11, 14, 2, 1, "#f08aa0");
    box(3, 14, 4, 1, "#fff");
    box(17, 14, 4, 1, "#fff");
    box(9, 16, 6, 2, "#fff3e0");
  },
  // The platform's pigeon, who has never once bought a ticket.
  "avatar-pigeon"({ box, disc }) {
    box(0, 0, 24, 24, ink);
    box(1, 1, 22, 22, "#d9c9a0");
    disc(12, 19, 7, ink);
    disc(12, 19, 6, "#7a8494");
    box(7, 15, 10, 3, "#5a9a7a");
    box(7, 16, 10, 1, "#9a6ab8");
    disc(12, 10, 5, ink);
    disc(12, 10, 4, "#8a94a4");
    box(14, 8, 2, 2, "#f0a030");
    box(15, 8, 1, 1, ink);
    box(16, 10, 4, 2, ink);
    box(17, 10, 2, 1, "#c9a87a");
  },
  "avatar-fox"({ box, disc }) {
    box(0, 0, 24, 24, ink);
    box(1, 1, 22, 22, "#2a4a3a");
    box(4, 17, 16, 6, "#d8642a");
    box(9, 17, 6, 6, "#fff3e0");
    disc(12, 12, 6, ink);
    disc(12, 12, 5, "#e8743a");
    box(4, 4, 4, 7, ink);
    box(16, 4, 4, 7, ink);
    box(5, 5, 2, 5, "#e8743a");
    box(17, 5, 2, 5, "#e8743a");
    box(8, 13, 8, 4, "#fff3e0");
    box(9, 11, 1, 2, ink);
    box(14, 11, 1, 2, ink);
    box(11, 15, 2, 1, ink);
  },
};
const avatarDrawn = (id) => id in AVATARS;
export function avatar(id) {
  const api = surface(24, 24);
  (AVATARS[id] || AVATARS["avatar-commuter"])(api);
  api.canvas.className = "avatar";
  api.canvas.setAttribute("aria-hidden", "true");
  return api.canvas;
}

export function cardBack(id) {
  return playingCard(null, id);
}

// Whether this file has its own drawing for an item, or uses its slot's
// default. Titles are words, so every one is "drawn".
export function drawn(slot, id) {
  if (slot === "back") return backDrawn(id);
  if (slot === "avatar") return avatarDrawn(id);
  if (slot === "chips") return id in CHIPS;
  if (slot === "felt") return id in FELTS;
  return true;
}

// A preview of any catalogue item, for the shop.
export function preview(slot, id) {
  if (slot === "back") return cardBack(id);
  if (slot === "avatar") return avatar(id);
  if (slot === "chips") return chipPreview(id);
  if (slot === "felt") return feltSwatch(id);
  return null;
}
