import {
  W,
  H,
  R,
  pockets,
  playable,
  distance,
  angleTo,
  offset,
} from "./table.js";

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
