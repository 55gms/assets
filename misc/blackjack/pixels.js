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
      letters[ch].forEach((bits, row) => {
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
  return { canvas, box, text, stamp };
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
export function playingCard(c) {
  const { canvas, box, text, stamp } = surface(36, 50);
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
    box(3, 3, 30, 42, "#273969");
    for (let j = 5; j < 44; j += 4)
      for (let i = 5 + (j % 8 === 5 ? 0 : 2); i < 32; i += 4)
        box(i, j, 1, 1, "#6580ab");
    box(6, 12, 24, 24, ink);
    box(7, 13, 22, 22, "#b03b54");
    box(8, 14, 20, 20, ink);
    stamp(star, 10, 16, gold, 3);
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

// Draw the conductor on an integer grid. Each band gives the left edge
// and height of a symmetric run of pixels, from the crown down.
export function conductor(menu = false) {
  const { canvas, box, stamp } = surface(64, 64);
  const ctx = canvas.getContext("2d");
  const pale = "#fffef1",
    blue = "#96bce6",
    ice = "#d4efff",
    navy = "#273d76";
  function bands(y, rows, color) {
    for (const [x, h] of rows) {
      box(x, y, 64 - x * 2, h, color);
      y += h;
    }
  }
  function frame(t, mood) {
    ctx.clearRect(0, 0, 64, 64);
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
      blue,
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
      ice,
    );
    box(14, 29, 31, 13, pale);
    box(16, 42, 26, 6, pale);
    box(19, 48, 18, 3, pale);
    box(12, 34, 2, 9, pale);
    // Hat, hatband, brass badge and visor.
    ctx.save();
    ctx.translate(0, bob < 0 ? -1 : 0);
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
      navy,
    );
    box(16, 7, 25, 2, "#536ba5");
    box(11, 9, 12, 2, "#536ba5");
    box(9, 11, 5, 2, "#8296c8");
    box(39, 10, 12, 7, "#182855");
    box(51, 12, 5, 4, "#182855");
    box(12, 17, 40, 5, ink);
    box(14, 18, 36, 3, red);
    box(14, 18, 24, 1, "#ff8d72");
    box(14, 22, 36, 1, gold);
    box(17, 24, 30, 2, navy);
    box(21, 26, 22, 1, "#526397");
    box(16, 24, 10, 1, blue);
    stamp(star, 27, 10, "#b3592d", 2);
    stamp(star, 27, 9, gold, 2);
    box(31, 10, 2, 3, white);
    for (const x of [13, 48]) box(x, 18, 3, 3, gold);
    ctx.restore();
    for (const x of [20, 38]) {
      if (blink) box(x, 36, 5, 2, ink);
      else if (mood === 2) stamp([".###.", "##.##", "#...#"], x, 34, ink);
      else {
        const h = mood === 1 ? 10 : 7;
        box(x, 32, 5, h - 2, ink);
        box(x + 1, 31, 3, h, ink);
        box(x + 1, 32, 2, 2, "white");
        if (mood === 1) box(x + 2, 37, 2, 2, blue);
      }
    }
    box(15, 39, 6, 2, "#ff9c9a");
    box(42, 39, 6, 2, "#ff9c9a");
    if (mood === 1) box(29, 40, 5, 5, ink);
    else if (mood === 2 || t % 16 === 5) {
      box(28, 39, 8, 5, ink);
      box(30, 43, 4, 2, red);
    } else stamp(["#.....#", ".#####."], 28, 39, ink);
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
      box(x + 2, y + 2, 8, 8, blue);
      box(x + 2, y + 2, 8, 6, pale);
    }
    ctx.restore();
  }
  frame(0, 0);
  return { canvas, frame };
}
