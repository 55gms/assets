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
const fork = [
  "#.#.#",
  "#.#.#",
  "#####",
  ".###.",
  "..#..",
  "..#..",
  "..#..",
  "..#..",
  "..#..",
];
const knife = [
  "..#",
  ".##",
  "###",
  "###",
  "###",
  ".##",
  ".#.",
  ".#.",
  ".#.",
  ".#.",
];
const horn = [".....##", "#...###", "######.", "######.", "#...###", ".....##"];
const BACKS = {
  // Navy with one gold star. Standard issue.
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
  // Every card already clipped by the conductor.
  "back-ticket"({ box, text, stamp }) {
    box(3, 3, 30, 42, "#e98a3a");
    box(5, 5, 26, 38, "#f3b064");
    for (let y = 8; y < 42; y += 6) box(3, y, 2, 2, ink);
    for (let y = 11; y < 42; y += 6) box(31, y, 2, 2, ink);
    text("21", 7, 13, 2, "#7a2a1a");
    box(8, 31, 20, 1, "#7a2a1a");
    box(8, 34, 14, 1, "#7a2a1a");
    // The clip: a star punched clean through.
    stamp(star, 22, 36, ink);
  },
  // Two lines of steel running off into the dark.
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
    box(3, 3, 30, 4, "#0f1f1a");
    box(3, 7, 30, 2, "#183128");
  },
  // Polished cutlery on white linen.
  "back-dining"({ box, stamp, disc }) {
    box(3, 3, 30, 42, "#7a1f35");
    for (let y = 3, row = 0; y < 45; y += 3, row++)
      for (let x = 3 + (row % 2) * 3; x < 33; x += 6)
        box(x, y, 3, 3, "#93304a");
    box(7, 10, 22, 28, "#f2ece0");
    box(7, 10, 22, 1, "#fffaf0");
    disc(18, 24, 7, "#c9c0ae");
    disc(18, 24, 6, "#fffaf0");
    disc(18, 24, 3, "#ece4d4");
    stamp(fork, 8, 20, "#8a96a8");
    stamp(knife, 26, 20, "#8a96a8");
  },
  // Franked, stamped and filed in triplicate.
  "back-postmark"({ box, stamp, disc, text }) {
    box(3, 3, 30, 42, "#efe3c6");
    box(20, 5, 11, 13, "#efe3c6");
    for (let x = 20; x < 31; x += 2) {
      box(x, 5, 1, 1, "#b8a27a");
      box(x, 17, 1, 1, "#b8a27a");
    }
    box(21, 6, 9, 11, "#c8364d");
    stamp(horn, 22, 9, "#fff1d0");
    disc(14, 20, 8, "#4a4a6a");
    disc(14, 20, 7, "#efe3c6");
    text("21", 9, 17, 1, "#4a4a6a");
    for (const y of [32, 36, 40])
      for (let x = 4; x < 32; x++)
        box(x, y + Math.round(Math.sin(x / 2.2)), 1, 1, "#4a4a6a");
  },
  // A crescent moon over drawn curtains.
  "back-moon"({ box, disc }) {
    box(3, 3, 30, 42, "#2b2156");
    for (const [x, y] of [
      [13, 7],
      [23, 9],
      [12, 37],
      [22, 40],
      [17, 5],
      [24, 30],
    ])
      box(x, y, 1, 1, "#d9ccff");
    disc(18, 22, 7, "#ffe7a3");
    disc(21, 19, 6, "#2b2156");
    for (const [x, dir] of [
      [3, 1],
      [33, -1],
    ]) {
      for (let y = 3; y < 45; y++) {
        const w = 6 - Math.round(2 * Math.sin(y / 6));
        box(dir > 0 ? x : x - w, y, w, 1, "#8e2038");
        box(dir > 0 ? x + w - 1 : x - w, y, 1, 1, "#5e1426");
      }
    }
    box(3, 3, 30, 2, "#5e1426");
    box(3, 5, 30, 1, gold);
  },
  // A green lamp swinging in a car nobody boarded.
  "back-lantern"({ box, ctx }) {
    box(3, 3, 30, 42, "#101a20");
    ctx.fillStyle = "#1e3a30";
    for (let k = 0; k < 24; k++) {
      const a = (k * Math.PI) / 12;
      ctx.fillRect(
        Math.round(19 + 13 * Math.cos(a)),
        Math.round(24 + 13 * Math.sin(a)),
        1,
        1,
      );
    }
    for (let y = 3; y < 12; y++)
      box(17 + Math.round((y - 3) / 5), y, 1, 1, "#5a6470");
    box(14, 11, 11, 2, ink);
    box(15, 10, 9, 1, "#5a6470");
    box(13, 13, 13, 15, ink);
    box(14, 14, 11, 13, "#2f9a5a");
    box(16, 16, 7, 9, "#8ef0b0");
    box(18, 19, 3, 4, "#fff7c0");
    box(19, 14, 1, 13, ink);
    box(14, 28, 11, 2, ink);
    box(15, 28, 9, 1, "#5a6470");
  },
  // Gilded for the few who ride to the end.
  "back-gold"({ box, ctx }) {
    box(3, 3, 30, 42, "#b98a2e");
    for (let y = 3; y < 45; y += 2) box(3, y, 30, 1, "#c99a3a");
    ctx.fillStyle = "#ffe08a";
    for (let k = 0; k < 9; k++) {
      const a = Math.PI * (0.1 + (0.8 * k) / 8);
      for (let r = 7; r < 40; r++)
        ctx.fillRect(
          Math.round(18 - r * Math.cos(a)),
          Math.round(41 - r * Math.sin(a)),
          1,
          1,
        );
    }
    box(4, 4, 28, 1, "#7a5418");
    box(4, 43, 28, 1, "#7a5418");
    box(4, 4, 1, 40, "#7a5418");
    box(31, 4, 1, 40, "#7a5418");
    box(12, 37, 12, 6, "#fff2c0");
    box(13, 36, 10, 1, "#fff2c0");
    box(15, 35, 6, 1, "#fff2c0");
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
    crown: "#273d76",
    hi: "#536ba5",
    hi2: "#8296c8",
    dark: "#182855",
    band: red,
    bandHi: "#ff8d72",
    trim: gold,
    visor: "#273d76",
    visorEdge: "#526397",
    visorHi: "#96bce6",
    badge: [star, gold, "#b3592d"],
  },
  pell: {
    crown: "#244a38",
    hi: "#3d6b52",
    hi2: "#5e8b70",
    dark: "#173326",
    band: "#7c2a3a",
    bandHi: "#a8495a",
    trim: "#d9a441",
    visor: "#1b1f2a",
    visorEdge: "#3a4152",
    visorHi: "#5a6478",
    badge: [horn, "#d9a441", "#7a5418"],
  },
  ghost: {
    crown: "#4a5670",
    hi: "#6d7a96",
    hi2: "#8d99b4",
    dark: "#323b52",
    band: "#5d6b84",
    bandHi: "#8796ae",
    trim: "#a9b6c6",
    visor: "#3a4560",
    visorEdge: "#56627d",
    visorHi: "#bfe6e8",
    badge: [star, "#a9b6c6", "#56627d"],
  },
  stationmaster: {
    crown: "#1a1d33",
    hi: "#34385a",
    hi2: "#4d5380",
    dark: "#0e1022",
    band: "#232744",
    bandHi: "#232744",
    trim: gold,
    visor: "#0e1022",
    visorEdge: "#e0a93a",
    visorHi: "#4d5380",
    braid: true,
    badge: [
      ["#.###.#", "##...##", ".#.#.#.", "##...##", "#.###.#"],
      gold,
      "#8a5a1a",
    ],
  },
};
const HOSTS = {
  ollie: { body: "#96bce6", light: "#d4efff", belly: "#fffef1", eyes: "round" },
  marguerite: {
    body: "#f0a487",
    light: "#ffd8c4",
    belly: "#fff4e8",
    eyes: "round",
    hat: "toque",
  },
  pell: { body: "#9fc3a0", light: "#d6ecd0", belly: "#fbfbef", eyes: "round" },
  dot: {
    body: "#b2a1df",
    light: "#e1d8fa",
    belly: "#fdf8ff",
    eyes: "droop",
    hat: "nightcap",
  },
  ghost: {
    body: "#a9d8dc",
    light: "#e2f8fa",
    belly: "#f7ffff",
    eyes: "hollow",
    alpha: 0.72,
  },
  stationmaster: {
    body: "#8da2c0",
    light: "#c9d6ea",
    belly: "#f4f1e6",
    eyes: "brow",
  },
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
    bands(
      3,
      [
        [23, 1],
        [16, 2],
        [11, 2],
        [7, 3],
        [5, 6],
        [7, 3],
        [10, 3],
        [12, 5],
        [15, 2],
        [20, 2],
      ],
      ink,
    );
    bands(
      5,
      [
        [23, 1],
        [16, 2],
        [11, 2],
        [8, 3],
        [7, 4],
        [9, 2],
        [12, 3],
      ],
      cap.crown,
    );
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
    const puffs = [
      [21, 9, 6],
      [32, 7, 7],
      [43, 9, 6],
    ];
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
    for (let i = 0; i < 9; i++)
      box(40 + i * 2, 6 + i * 2 + (i > 4 ? sway : 0), 8 - (i >> 1), 5, ink);
    for (let i = 0; i < 9; i++)
      box(
        41 + i * 2,
        7 + i * 2 + (i > 4 ? sway : 0),
        6 - (i >> 1),
        3,
        i % 3 ? "#3c4b8f" : "#e9e6ff",
      );
    disc(58, 27 + sway, 4, ink);
    disc(58, 27 + sway, 3, "#fbf7ff");
    bands(
      6,
      [
        [21, 2],
        [16, 3],
        [13, 4],
        [11, 6],
      ],
      ink,
    );
    bands(
      7,
      [
        [22, 2],
        [17, 3],
        [14, 4],
        [12, 5],
      ],
      "#3c4b8f",
    );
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
    bands(
      16,
      [
        [19, 3],
        [15, 4],
        [12, 5],
        [10, 8],
        [9, 10],
        [8, 7],
        [6, 3],
        [8, 2],
        [12, 2],
      ],
      ink,
    );
    bands(
      18,
      [
        [20, 3],
        [16, 4],
        [14, 4],
        [12, 8],
        [11, 10],
        [10, 6],
        [9, 3],
        [13, 2],
      ],
      look.body,
    );
    bands(
      22,
      [
        [18, 3],
        [15, 4],
        [13, 13],
        [14, 6],
        [16, 4],
        [20, 3],
      ],
      look.light,
    );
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
      const tash = [
        "#...####.####...#",
        "##.#####.#####.##",
        ".#######.#######.",
        "..#####...#####..",
      ];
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
      bands(
        40,
        [
          [19, 3],
          [17, 4],
          [18, 3],
          [20, 3],
          [23, 2],
          [27, 2],
        ],
        "#d5d9e2",
      );
      for (let y = 43; y < 56; y += 3) box(22 + (y % 2), y, 20, 1, "#b2b8c6");
      stamp(
        ["##..........##", ".############.", "..####..####.."],
        25,
        38,
        "#e8ebf0",
      );
      if (mood === 1) box(29, 42, 6, 3, ink);
      else box(28, 42, 8, 1, mood === 2 ? ink : "#6b5466");
    }
  }
  frame(0, 0);
  return { canvas, frame };
}
export const conductor = (menu = false) => host("ollie", menu);

// Chip sets: four denominations, smallest first, each with its lettering
// colour. Stamp sheets are square and perforated, not round.
const CHIPS = {
  // Red, white and blue clay, a little chipped.
  "chips-classic": {
    faces: ["#c73457", "#e9e2d0", "#26447d", "#272041"],
    inks: ["#fff8da", "#2a1a22", "#fff8da", "#fff8da"],
    edge: "#fff8da",
  },
  // Old fare tokens.
  "chips-brass": {
    faces: ["#8a5a1c", "#b47a26", "#d49b3a", "#5e3c12"],
    inks: ["#fff3cf", "#fff3cf", "#3a2410", "#fff3cf"],
    edge: "#ffeab0",
  },
  // Perforated, gummed and legal tender in the Mail Car.
  "chips-stamp": {
    faces: ["#c8364d", "#2f7a5a", "#2c4f9e", "#7a3a8a"],
    inks: ["#fff1d0", "#fff1d0", "#fff1d0", "#fff1d0"],
    edge: "#fff1d0",
    square: true,
  },
  // Pale stones that glow when the lights go down.
  "chips-moonstone": {
    faces: ["#cfd8ea", "#b7c4e0", "#e4e9f5", "#8f9dc4"],
    inks: ["#1b2340", "#1b2340", "#1b2340", "#f4f6ff"],
    edge: "#ffffff",
  },
  // From a dinner service lost in 1923.
  "chips-bone": {
    faces: ["#f4f1e8", "#e6e0cf", "#f8f6ef", "#d8d0bb"],
    inks: ["#2c4f9e", "#2c4f9e", "#2c4f9e", "#2c4f9e"],
    edge: "#2c4f9e",
  },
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
    "--radius": set.square ? "0" : "50%",
    color: set.inks[i % 4],
  };
}

function drawChip({ disc, box }, cx, cy, r, face, edge, square) {
  if (square) {
    box(cx - r - 1, cy - r, 2 * r + 3, 2 * r + 2, ink);
    box(cx - r, cy - r + 1, 2 * r + 1, 2 * r, face);
    for (let k = -r; k <= r; k += 2) {
      box(cx + k, cy - r + 1, 1, 1, edge);
      box(cx + k, cy + r, 1, 1, edge);
    }
    box(cx - 1, cy - 1, 3, 3, shade(face, 0.3));
    return;
  }
  disc(cx, cy + 1, r + 1, ink);
  disc(cx, cy, r + 1, ink);
  disc(cx, cy, r, face);
  for (let k = 0; k < 8; k++) {
    const a = (k * Math.PI) / 4;
    box(
      Math.round(cx + (r - 1) * Math.cos(a)),
      Math.round(cy + (r - 1) * Math.sin(a)),
      1,
      1,
      edge,
    );
  }
  disc(cx, cy, Math.max(1, r - 3), shade(face, -0.3));
  disc(cx, cy, Math.max(1, r - 4), shade(face, 0.15));
}
// One chip seen from the side, for the stacks on the felt: a top face and a
// striped edge. Stacked chips overlap so only the top one shows its face.
export const CHIP_W = 17,
  CHIP_H = 9,
  CHIP_STEP = 3;
export function chipSide(id, i) {
  const { canvas, box } = surface(CHIP_W, CHIP_H);
  const set = chipSet(id);
  const face = set.faces[i % 4];
  const ellipse = (cx, cy, rx, ry, color) => {
    for (let y = -ry; y <= ry; y++) {
      const w = Math.round(rx * Math.sqrt(1 - (y / (ry + 0.5)) ** 2));
      box(cx - w, cy + y, 2 * w + 1, 1, color);
    }
  };
  if (set.square) {
    box(0, 1, CHIP_W, CHIP_H - 1, ink);
    box(1, 2, CHIP_W - 2, 3, face);
    box(1, 5, CHIP_W - 2, 2, shade(face, -0.4));
    for (let x = 2; x < CHIP_W - 2; x += 3) box(x, 5, 1, 2, set.edge);
    box(6, 3, 5, 1, shade(face, 0.3));
    return canvas;
  }
  ellipse(8, 5, 8, 3, ink);
  ellipse(8, 3, 8, 3, ink);
  ellipse(8, 5, 7, 2, shade(face, -0.45));
  box(1, 3, 15, 3, shade(face, -0.45));
  for (const x of [2, 7, 12]) box(x, 4, 2, 2, set.edge);
  ellipse(8, 3, 7, 2, face);
  ellipse(8, 3, 4, 1, shade(face, -0.25));
  box(6, 3, 5, 1, shade(face, 0.25));
  box(3, 2, 1, 1, set.edge);
  box(13, 2, 1, 1, set.edge);
  box(8, 1, 1, 1, set.edge);
  return canvas;
}

export function chipPreview(id) {
  const api = surface(44, 22);
  const set = chipSet(id);
  set.faces.forEach((face, i) =>
    drawChip(api, 7 + i * 10, 10 + (i % 2) * 2, 6, face, set.edge, set.square),
  );
  return api.canvas;
}

// Felts tint the table's cloth; green is the cloth as painted.
const FELTS = {
  "felt-green": null,
  "felt-navy": "#1c3478",
  "felt-burgundy": "#6a1428",
  "felt-mailbag": "#7a6440",
  "felt-velvet": "#552067",
  "felt-fog": "#6f7f8c",
};
export const feltTint = (id) => FELTS[id] ?? null;
export function feltSwatch(id) {
  const { canvas, box, stamp } = surface(40, 24);
  const base = feltTint(id) ? shade(feltTint(id), -0.25) : "#0f3b39";
  box(0, 0, 40, 24, "#4a2014");
  box(1, 1, 38, 22, "#7a3a22");
  box(3, 3, 34, 18, base);
  for (let y = 4; y < 20; y += 3)
    for (let x = 4 + (y % 2) * 2; x < 36; x += 4)
      box(x, y, 1, 1, shade(base, 0.12));
  for (let x = 5; x < 35; x += 3) {
    box(x, 5, 2, 1, shade(base, 0.45));
    box(x, 18, 2, 1, shade(base, 0.45));
  }
  // Sacking with a faded post horn; fog lying in bands.
  if (id === "felt-mailbag") stamp(horn, 17, 9, shade(base, 0.3));
  if (id === "felt-fog")
    for (const [x, y, w] of [
      [5, 8, 14],
      [16, 12, 18],
      [8, 15, 12],
    ])
      box(x, y, w, 2, shade(base, 0.25));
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
  // Coat, scarf, the 11:52 home.
  "avatar-commuter": person({
    bg: "#3b5b8f",
    coat: "#2a2f4a",
    skin: "#f1c48e",
    collar: "#c8364d",
    draw({ box }) {
      box(5, 4, 14, 4, ink);
      box(6, 5, 12, 3, "#6b6f7a");
      box(6, 5, 12, 1, "#8a8f9a");
      box(13, 8, 7, 1, ink);
      box(5, 18, 14, 2, "#c8364d");
      box(14, 20, 3, 3, "#c8364d");
    },
  }),
  // Headphones on, essay due at nine.
  "avatar-student": person({
    bg: "#5a4a8a",
    coat: "#3a6a5a",
    skin: "#c98a5a",
    draw({ box }) {
      box(6, 4, 12, 4, "#2a1a14");
      box(5, 6, 3, 3, "#2a1a14");
      box(15, 5, 4, 2, "#3a2418");
      box(5, 4, 14, 1, ink);
      box(4, 5, 1, 5, ink);
      box(19, 5, 1, 5, ink);
      box(3, 9, 3, 5, ink);
      box(18, 9, 3, 5, ink);
      box(4, 10, 1, 3, "#e8a33a");
      box(19, 10, 1, 3, "#e8a33a");
      box(10, 18, 1, 4, "#d6ecd0");
      box(13, 18, 1, 4, "#d6ecd0");
    },
  }),
  // Plays the same three chords between stations.
  "avatar-busker": person({
    bg: "#3a6a5a",
    coat: "#4a3a2a",
    skin: "#c9875a",
    collar: "#e8a33a",
    draw({ box }) {
      box(6, 3, 12, 5, ink);
      box(7, 4, 10, 4, "#c8364d");
      box(7, 7, 10, 1, "#ef6b7d");
      box(11, 2, 2, 2, "#ef6b7d");
      box(9, 15, 6, 1, "#7a4a2a");
      for (let i = 0; i < 6; i++) box(5 + i * 2, 22 - i, 2, 1, "#e8a33a");
    },
  }),
  // Holding the map upside down since Platform Nine.
  "avatar-tourist": person({
    bg: "#7ac0d8",
    coat: "#e8a33a",
    skin: "#f6c9a0",
    collar: "#2a8a6a",
    draw({ box }) {
      box(3, 6, 18, 2, ink);
      box(4, 6, 16, 1, "#f3e3b0");
      box(7, 3, 10, 4, ink);
      box(8, 3, 8, 3, "#f3e3b0");
      box(8, 5, 8, 1, "#c8364d");
      box(9, 13, 1, 1, "#d98a6a");
      box(14, 13, 1, 1, "#d98a6a");
      box(6, 18, 12, 5, ink);
      box(7, 19, 10, 4, "#f2ead0");
      box(10, 19, 1, 4, "#c8b890");
      box(13, 19, 1, 4, "#c8b890");
      box(8, 21, 2, 1, "#2c4f9e");
      box(14, 20, 2, 1, "#2a8a6a");
    },
  }),
  // Has opinions about the house red.
  "avatar-sommelier": person({
    bg: "#6a1428",
    coat: "#1a1a24",
    skin: "#f0c8a8",
    collar: "#f2ece0",
    draw({ box }) {
      box(6, 4, 12, 4, "#1a1410");
      box(5, 6, 2, 4, "#1a1410");
      box(17, 6, 2, 4, "#1a1410");
      box(10, 4, 1, 3, "#4a3a30");
      box(9, 18, 6, 2, "#8e2038");
      box(11, 18, 2, 2, "#c8364d");
      box(17, 15, 4, 3, ink);
      box(18, 16, 2, 1, "#9a1a3a");
      box(18, 18, 1, 3, ink);
      box(17, 21, 3, 1, ink);
    },
  }),
  // Sorts four hundred letters an hour, and your cards.
  "avatar-clerk": person({
    bg: "#9fc3a0",
    coat: "#d8d0bb",
    skin: "#e9b98a",
    collar: "#2c4f9e",
    draw({ box }) {
      box(6, 4, 12, 3, "#6a4a2a");
      box(4, 7, 16, 3, ink);
      box(5, 7, 14, 2, "#3f9a5a");
      box(5, 7, 14, 1, "#7fd6a0");
      box(18, 5, 1, 6, "#e8a33a");
      box(18, 4, 1, 1, "#f08aa0");
      box(5, 19, 2, 2, "#c8364d");
      box(17, 19, 2, 2, "#c8364d");
    },
  }),
  // Booked a berth. Has not slept in it.
  "avatar-insomniac": person({
    bg: "#1d2142",
    coat: "#7a6a9a",
    skin: "#e8d0c0",
    eyes: false,
    draw({ box }) {
      for (const [x, h] of [
        [6, 4],
        [8, 5],
        [10, 3],
        [12, 6],
        [14, 4],
        [16, 5],
      ])
        box(x, 8 - h, 2, h + 1, "#5a3a2a");
      box(6, 5, 12, 3, "#5a3a2a");
      box(8, 11, 3, 1, ink);
      box(13, 11, 3, 1, ink);
      box(9, 12, 1, 1, ink);
      box(14, 12, 1, 1, ink);
      box(8, 13, 3, 1, "#9a7ab8");
      box(13, 13, 3, 1, "#9a7ab8");
      box(15, 18, 5, 5, ink);
      box(16, 19, 3, 4, "#f2ece0");
      box(19, 20, 2, 2, ink);
      box(16, 16, 1, 2, "#c9d3d9");
      box(18, 15, 1, 2, "#c9d3d9");
    },
  }),
  // Someone on this train is counting cards.
  "avatar-detective": person({
    bg: "#5a4a3a",
    coat: "#8a6a44",
    skin: "#efc59a",
    collar: "#5a3a22",
    draw({ box, disc }) {
      box(5, 3, 14, 6, ink);
      box(6, 4, 12, 4, "#a08458");
      for (let x = 6; x < 18; x += 2) box(x, 5, 1, 1, "#7a6440");
      box(3, 8, 5, 1, ink);
      box(16, 8, 5, 1, ink);
      box(5, 1, 2, 3, "#a08458");
      disc(17, 19, 3, ink);
      disc(17, 19, 2, "#cfe9ee");
      box(14, 21, 2, 2, ink);
    },
  }),
  // Talks to the passengers no one else can see.
  "avatar-medium": person({
    bg: "#2a1a3a",
    coat: "#7a3a8a",
    skin: "#d9a07a",
    draw({ box, disc }) {
      box(5, 4, 14, 5, "#4a2a6a");
      box(4, 7, 3, 6, "#4a2a6a");
      box(17, 7, 3, 6, "#4a2a6a");
      for (let x = 6; x < 18; x += 3) box(x, 8, 2, 1, gold);
      box(5, 13, 2, 3, gold);
      box(17, 13, 2, 3, gold);
      box(6, 14, 1, 1, "#4a2a6a");
      box(17, 14, 1, 1, "#4a2a6a");
      disc(12, 19, 4, ink);
      disc(12, 19, 3, "#7fc8f0");
      box(11, 17, 2, 1, "#e4f6ff");
      box(8, 22, 8, 1, gold);
    },
  }),
  // Gold braid and a grey beard. Earned, never bought.
  "avatar-stationmaster": person({
    bg: "#2a2440",
    coat: "#1a1d33",
    skin: "#e9b98a",
    collar: gold,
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
      box(4, 19, 2, 1, gold);
      box(18, 19, 2, 1, gold);
    },
  }),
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
