// Coordinates are in felt units, measured from the top left cushion.
export const W = 1000,
  H = 500,
  R = 14,
  border = 48;
export const pockets = [0, H].flatMap((y) =>
  [0, W / 2, W].map((x) => ({ x, y })),
);
export const group = (n) => (n === 8 ? "8 ball" : n < 8 ? "Solids" : "Stripes");
export const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export const angleTo = (a, b) => Math.atan2(b.y - a.y, b.x - a.x);
export const offset = (p, angle, d) => ({
  x: p.x + Math.cos(angle) * d,
  y: p.y + Math.sin(angle) * d,
});

export function rack() {
  const balls = [];
  function add(n, x, y) {
    balls[n] = { n, x, y, vx: 0, vy: 0, down: false };
  }
  add(0, 250, 250);
  const order = [1, 10, 3, 4, 8, 12, 13, 5, 11, 6, 7, 14, 2, 15, 9];
  let index = 0;
  for (let row = 0; row < 5; row++) {
    for (let col = 0; col <= row; col++) {
      add(
        order[index++],
        750 + row * Math.sqrt(3) * (R + 0.06),
        250 + (2 * col - row) * (R + 0.06),
      );
    }
  }
  return balls;
}

function nearPocket(p) {
  return pockets.some((h) => distance(p, h) < (h.x === W / 2 ? 24 : 32));
}

export function playable(p) {
  return p.x >= R && p.x <= W - R && p.y >= R && p.y <= H - R && !nearPocket(p);
}

export function canPlace(balls, p) {
  return (
    playable(p) &&
    balls.every((b) => !b.n || b.down || distance(p, b) > 2 * R + 0.1)
  );
}

// Resolve equal-mass impacts along the line between centers. The tangential
// velocity stays with each ball, giving a cut shot its two separate paths.
export function step(balls, dt, shot, sound) {
  for (const b of balls) {
    if (b.down) continue;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    if (nearPocket(b)) {
      b.down = true;
      b.vx = b.vy = 0;
      shot.potted.push(b.n);
      sound(110, 1);
      continue;
    }
    if (b.x < R || b.x > W - R) {
      b.x = Math.max(R, Math.min(W - R, b.x));
      b.vx = (b.x === R ? 1 : -1) * Math.abs(b.vx) * 0.82;
      sound(210, Math.abs(b.vx) / 900);
    }
    if (b.y < R || b.y > H - R) {
      b.y = Math.max(R, Math.min(H - R, b.y));
      b.vy = (b.y === R ? 1 : -1) * Math.abs(b.vy) * 0.82;
      sound(210, Math.abs(b.vy) / 900);
    }
    const speed = Math.hypot(b.vx, b.vy);
    if (speed) {
      const slow = Math.max(0, 1 - dt * (155 / speed + 0.28));
      b.vx *= slow;
      b.vy *= slow;
    }
  }

  for (const a of balls) {
    if (a.down) continue;
    for (let i = a.n + 1; i < balls.length; i++) {
      const b = balls[i];
      if (b.down) continue;
      const d = distance(a, b);
      if (d >= 2 * R || !d) continue;
      const nx = (b.x - a.x) / d,
        ny = (b.y - a.y) / d;
      const overlap = R - d / 2;
      a.x -= nx * overlap;
      a.y -= ny * overlap;
      b.x += nx * overlap;
      b.y += ny * overlap;
      const closing = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
      if (closing <= 0) continue;
      if (!a.n) shot.first ??= b.n;
      const impulse = closing * 0.985;
      a.vx -= nx * impulse;
      a.vy -= ny * impulse;
      b.vx += nx * impulse;
      b.vy += ny * impulse;
      sound(770, closing / 850);
    }
  }
  return balls.some((b) => b.vx || b.vy);
}

// Trace the moving ball's center to its first contact. Shared by the
// aiming guide and the computer's checks for obstructed shots.
export function trace(balls, from, angle) {
  const dx = Math.cos(angle),
    dy = Math.sin(angle);
  let travel = Math.min(
    dx ? ((dx > 0 ? W - R : R) - from.x) / dx : Infinity,
    dy ? ((dy > 0 ? H - R : R) - from.y) / dy : Infinity,
  );
  let hit = null;
  for (const b of balls) {
    if (!b.n || b.down || b === from) continue;
    const x = b.x - from.x,
      y = b.y - from.y;
    const along = x * dx + y * dy;
    const across = x * dy - y * dx;
    if (along <= 0 || Math.abs(across) >= 2 * R) continue;
    const t = Math.max(0, along - Math.sqrt(4 * R * R - across * across));
    if (t < travel) {
      travel = t;
      hit = b;
    }
  }
  return { end: offset(from, angle, travel), hit };
}

export function planShot(balls, targets) {
  const cue = balls[0];
  let best;
  // Prefer short, straight pots. The cue must reach the ghost ball
  // directly behind the target as seen from the pocket.
  for (const b of targets) {
    const direct = angleTo(cue, b);
    const visible = trace(balls, cue, direct).hit === b;
    const score = (visible ? 3000 : 5000) + distance(cue, b);
    if (!best || score < best.score) best = { score, angle: direct, power: 60 };
    for (const pocket of pockets) {
      const path = angleTo(b, pocket);
      const ghost = offset(b, path, -2 * R);
      if (!playable(ghost) || trace(balls, b, path).hit) continue;
      const angle = angleTo(cue, ghost);
      const cut = Math.cos(path - angle);
      if (cut < 0.44 || trace(balls, cue, angle).hit !== b) continue;
      const approach = distance(cue, ghost);
      const run = distance(b, pocket);
      const score = approach + run + 1200 * (1 - cut);
      if (score < best.score) {
        const power = Math.min(
          100,
          (Math.sqrt(420 * run + 32000) / cut + approach * 0.46) / 16,
        );
        best = { score, angle, power };
      }
    }
  }
  best.angle += (Math.random() - 0.5) * 0.028;
  return best;
}
