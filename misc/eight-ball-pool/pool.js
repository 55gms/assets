import {
  W,
  H,
  border,
  group,
  angleTo,
  distance,
  rack,
  canPlace,
  step,
  planShot,
} from "./table.js";
import { render, sprites } from "./draw.js";

const $ = (id) => document.getElementById(id);
const table = $("table"),
  power = $("power"),
  shoot = $("shoot");
const menu = document.querySelector("dialog");
const status = $("status");
const portrait = matchMedia("(max-aspect-ratio: 4/5)");
let balls, names, groups, player, phase, angle, shot, cpuWait, result;
let audio,
  lastSound = 0,
  muted = false;

function sound(hz, strength) {
  if (muted || !audio || strength < 0.05) return;
  const t = audio.currentTime;
  if (t - lastSound < 0.035 && hz !== 110) return;
  lastSound = t;
  const tone = audio.createOscillator(),
    gain = audio.createGain();
  tone.frequency.setValueAtTime(hz, t);
  tone.frequency.exponentialRampToValueAtTime(hz / 2, t + 0.04);
  gain.gain.setValueAtTime(Math.min(1, strength) * 0.2, t);
  gain.gain.exponentialRampToValueAtTime(
    0.001,
    t + (hz === 110 ? 0.18 : 0.055),
  );
  tone.connect(gain).connect(audio.destination);
  tone.start(t);
  tone.stop(t + 0.2);
}
$("sound").onclick = () => {
  muted = !muted;
  $("sound").setAttribute("aria-pressed", String(!muted));
};

function targets(i = player) {
  const left = balls.filter(
    (b) =>
      b.n && !b.down && b.n !== 8 && (!groups[i] || groups[i] === group(b.n)),
  );
  return left.length ? left : [balls[8]];
}

function draw() {
  const aim =
    phase === "aim" || phase === "cpu"
      ? { angle, power: Number(power.value), targets: targets() }
      : null;
  render(table, balls, aim, phase === "place");
}

function update(message) {
  status.textContent = message;
  for (const [i, id] of ["left", "right"].entries()) {
    const panel = $(id);
    panel.classList.toggle("active", i === player);
    const name = document.createElement("strong");
    name.textContent = names[i];
    const label = document.createElement("small");
    label.textContent = groups[i]
      ? targets(i)[0].n === 8
        ? "8 ball"
        : groups[i]
      : "Open table";
    panel.replaceChildren(name, label);
    if (groups[i]) {
      const row = document.createElement("div");
      for (const b of targets(i)) {
        const icon = document.createElement("img");
        icon.src = sprites[b.n].toDataURL();
        icon.alt = String(b.n);
        row.append(icon);
      }
      panel.append(row);
    }
  }
  power.disabled = phase !== "aim";
  shoot.disabled = !["aim", "place", "over"].includes(phase);
  shoot.textContent =
    phase === "over" ? "Replay" : phase === "place" ? "Place" : "Shoot";
  table.style.cursor =
    phase === "aim" ? "crosshair" : phase === "place" ? "move" : "default";
  draw();
}

function setPower(value) {
  power.value = Math.round(value);
  document.querySelector("output").textContent = power.value + "%";
}
power.oninput = () => {
  setPower(power.value);
  draw();
};

function newGame(local) {
  menu.close();
  balls = rack();
  names = local ? ["Player 1", "Player 2"] : ["You", "Computer"];
  groups = [null, null];
  player = 0;
  phase = "aim";
  angle = 0;
  result = "";
  setPower(85);
  update("Tap the table to aim, then shoot to break.");
}

function beginTurn(reason, ballInHand = false) {
  const cue = balls[0];
  const cpu = names[player] === "Computer";
  if (ballInHand) {
    cue.down = false;
    // Search from the head spot for a free placement after a foul.
    for (let i = 0; i < 16; i++) {
      const spot = { x: 250 + (i % 8) * 64, y: 250 + Math.floor(i / 8) * 64 };
      if (canPlace(balls, spot)) {
        Object.assign(cue, spot);
        break;
      }
    }
    if (!cpu) {
      phase = "place";
      const who = names[player] === "You" ? "" : names[player] + ", ";
      update(
        reason + " · " + who + "tap to move the cue ball, then press Place.",
      );
      return;
    }
  }
  if (cpu) {
    const plan = planShot(balls, targets());
    phase = "cpu";
    cpuWait = 1.15;
    angle = plan.angle;
    setPower(plan.power);
    update(reason + " · Computer is aiming…");
    return;
  }
  phase = "aim";
  const nearest = targets().sort(
    (a, b) => distance(cue, a) - distance(cue, b),
  )[0];
  angle = angleTo(cue, nearest);
  setPower(48);
  update(
    reason +
      " · " +
      (player === 0 && names[0] === "You"
        ? "Your turn"
        : names[player] + " to shoot"),
  );
}

function strike() {
  if (!muted && window.AudioContext) {
    audio ??= new AudioContext();
    if (audio.state === "suspended") audio.resume();
  }
  sound(480, 1);
  // Eligibility is fixed at impact. Potting the last solid or stripe
  // does not legalize the 8 on that same shot.
  shot = { first: null, potted: [], legal: targets().map((b) => b.n) };
  phase = "rolling";
  const speed = 16 * power.value;
  balls[0].vx = Math.cos(angle) * speed;
  balls[0].vy = Math.sin(angle) * speed;
  update(names[player] === "You" ? "Your shot" : names[player] + "’s shot");
}

function finishShot() {
  const { first, potted, legal } = shot;
  const foul = potted.includes(0)
    ? "Scratch"
    : !first
      ? "No contact"
      : !legal.includes(first)
        ? "Wrong ball first"
        : "";
  if (potted.includes(8)) {
    const loss = foul || !legal.includes(8);
    if (loss) player = 1 - player;
    phase = "over";
    result = names[player] === "You" ? "You win!" : names[player] + " wins!";
    update(
      result +
        (loss ? " · " + (foul || "8 ball sunk early") : " · 8 ball sunk"),
    );
    return;
  }
  if (!foul && potted.length && !groups[player]) {
    groups[player] = group(potted[0]);
    groups[1 - player] = groups[player] === "Solids" ? "Stripes" : "Solids";
  }
  const keep = !foul && potted.some((n) => legal.includes(n));
  if (!keep) player = 1 - player;
  beginTurn(foul || (keep ? "Nice shot" : "Turn over"), !!foul);
}

shoot.onclick = () => {
  if (phase === "over") newGame(names[1] !== "Computer");
  else if (phase === "place") beginTurn("Cue ball placed");
  else if (phase === "aim") strike();
};
$("menu").onclick = () => {
  $("heading").textContent = result || "New game";
  menu.showModal();
};
$("close").onclick = () => menu.close();
$("cpu").onclick = () => newGame(false);
$("local").onclick = () => newGame(true);

function point(event) {
  const rect = table.getBoundingClientRect();
  const u = (event.clientX - rect.left) / rect.width;
  const v = (event.clientY - rect.top) / rect.height;
  const p = {
    x: (portrait.matches ? v : u) * (W + 2 * border) - border,
    y: (portrait.matches ? 1 - u : v) * (H + 2 * border) - border,
  };
  if (phase === "place") {
    if (canPlace(balls, p)) Object.assign(balls[0], p);
  } else if (phase === "aim" && distance(balls[0], p) > 3) {
    angle = angleTo(balls[0], p);
  }
  draw();
}
table.onpointerdown = (e) => {
  if (!e.isPrimary || e.button !== 0) return;
  table.setPointerCapture(e.pointerId);
  point(e);
};
table.onpointermove = (e) => {
  if (table.hasPointerCapture(e.pointerId)) point(e);
};

window.addEventListener("keydown", (e) => {
  if (menu.open || !["aim", "place"].includes(phase)) return;
  if (e.code === "Space" && e.target.tagName !== "BUTTON") {
    e.preventDefault();
    if (!e.repeat) shoot.click();
    return;
  }
  if (!e.key.startsWith("Arrow")) return;
  e.preventDefault();
  const x = Number(e.key === "ArrowRight") - Number(e.key === "ArrowLeft");
  const y = Number(e.key === "ArrowDown") - Number(e.key === "ArrowUp");
  if (phase === "place") {
    const p = {
      x: balls[0].x + 5 * (portrait.matches ? y : x),
      y: balls[0].y + 5 * (portrait.matches ? -x : y),
    };
    if (canPlace(balls, p)) Object.assign(balls[0], p);
  } else {
    angle += x * (e.shiftKey ? 0.001 : 0.006);
    setPower(Number(power.value) - y * 2);
  }
  draw();
});
window.addEventListener("resize", draw);

let previous = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - previous) / 1000);
  previous = now;
  if (!menu.open) {
    if (phase === "cpu") {
      cpuWait -= dt;
      if (cpuWait <= 0) strike();
    } else if (phase === "rolling") {
      // Small substeps keep even a full-power break below a ball radius.
      const count = Math.ceil(dt * 240);
      for (let i = 0; i < count; i++) {
        if (!step(balls, dt / count, shot, sound)) {
          finishShot();
          break;
        }
      }
      draw();
    }
  }
  requestAnimationFrame(frame);
}
newGame(false);
requestAnimationFrame(frame);
