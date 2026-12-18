import {
  W,
  H,
  border,
  targets as legalTargets,
  TICK,
  angleTo,
  distance,
  rack,
  canPlace,
  step,
  startShot,
  finishShot,
} from "./table.js";
import { planShot } from "./aim.js";
import { setupOnline } from "./online.js";
import { render, sprites } from "./draw.js";

const $ = (id) => document.getElementById(id);
const table = $("table"),
  power = $("power"),
  shoot = $("shoot");
const menu = $("game");
const online = setupOnline(receive, () => newGame(false));
let elapsed = 0;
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
$("lobby").addEventListener("click", enableAudio, { once: true });
$("sound").onclick = () => {
  muted = !muted;
  $("sound").setAttribute("aria-pressed", String(!muted));
};

function targets(i = player) {
  return legalTargets(balls, groups[i]);
}

function draw() {
  const aim = ["aim", "cpu", "watch"].includes(phase)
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
    phase === "over"
      ? online.active
        ? "Rematch"
        : "Replay"
      : phase === "place"
        ? "Place"
        : "Shoot";
  table.style.cursor =
    phase === "aim" ? "crosshair" : phase === "place" ? "move" : "default";
  draw();
}

function setPower(value) {
  power.value = Math.round(value);
  document.querySelector("output").textContent = power.value + "%";
}
let preview;
function aimChanged() {
  draw();
  if (online.active && phase === "aim" && !preview) {
    preview = setTimeout(() => {
      preview = null;
      if (online.active && phase === "aim")
        online.send("aim", { angle, power: Number(power.value) });
    }, 65);
  }
}
power.oninput = () => {
  setPower(power.value);
  aimChanged();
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

function beginTurn(turn) {
  const { reason } = turn;
  player = turn.player;
  phase = turn.phase;
  result = "";
  if (phase === "over") {
    result = names[player] === "You" ? "You win!" : names[player] + " wins!";
    update(result + " · " + reason);
    return;
  }
  if (names[player] === "Computer") {
    const plan = planShot(balls, targets());
    phase = "cpu";
    cpuWait = 1.15;
    angle = plan.angle;
    setPower(plan.power);
    update(reason + " · Computer is aiming…");
    return;
  }
  const watching = online.active && player !== online.seat;
  if (phase === "place") {
    if (watching) {
      phase = "wait";
      update(reason + " · Opponent is placing the cue ball.");
      return;
    }
    const who = names[player] === "You" ? "" : names[player] + ", ";
    update(
      reason + " · " + who + "tap to move the cue ball, then press Place.",
    );
    return;
  }
  const cue = balls[0];
  const nearest = targets().sort(
    (a, b) => distance(cue, a) - distance(cue, b),
  )[0];
  angle = angleTo(cue, nearest);
  setPower(reason === "Break" ? 85 : 48);
  if (watching) phase = "watch";
  const action =
    names[player] === "You" ? "Your turn" : names[player] + " to shoot";
  update(reason + " · " + action);
}

function enableAudio() {
  if (!muted && window.AudioContext) {
    audio ??= new AudioContext();
    if (audio.state === "suspended") audio.resume();
  }
}

function strike() {
  sound(480, 1);
  shot = startShot(balls, groups[player], angle, Number(power.value));
  elapsed = 0;
  phase = "rolling";
  update(names[player] === "You" ? "Your shot" : names[player] + "’s shot");
}

function receive(m) {
  switch (m.t) {
    case "state":
      balls = m.balls;
      groups = m.groups;
      names = m.seat === 0 ? ["You", "Opponent"] : ["Opponent", "You"];
      beginTurn(m);
      break;
    case "aim":
    case "shot":
      angle = m.angle;
      setPower(m.power);
      if (m.t === "shot") strike();
      else draw();
      break;
    case "rematch":
      status.textContent = result + " · Opponent wants a rematch.";
      break;
  }
}

shoot.onclick = () => {
  enableAudio();
  if (online.active) {
    if (phase === "over") {
      online.send("rematch");
      shoot.disabled = true;
      status.textContent = result + " · Waiting for opponent…";
    } else {
      if (phase === "place")
        online.send("place", { x: balls[0].x, y: balls[0].y });
      else if (phase === "aim")
        online.send("shoot", { angle, power: Number(power.value) });
      phase = "wait";
      update("Sending move…");
    }
    return;
  }
  if (phase === "over") newGame(names[1] !== "Computer");
  else if (phase === "place")
    beginTurn({ player, phase: "aim", reason: "Cue ball placed" });
  else if (phase === "aim") strike();
};
$("menu").onclick = () => {
  $("heading").textContent =
    result || (online.active ? "Online match" : "New game");
  for (const id of ["cpu", "local", "playOnline"]) $(id).hidden = online.active;
  $("leave").hidden = !online.active;
  menu.showModal();
};
$("close").onclick = () => menu.close();
$("cpu").onclick = () => newGame(false);
$("local").onclick = () => newGame(true);

function point(event) {
  if (!["place", "aim"].includes(phase)) return;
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
  aimChanged();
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
  if ($("lobby").open || menu.open || !["aim", "place"].includes(phase)) return;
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
  aimChanged();
});
window.addEventListener("resize", draw);

let previous = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - previous) / 1000);
  previous = now;
  if (online.active || (!menu.open && !$("lobby").open)) {
    if (phase === "cpu") {
      cpuWait -= dt;
      if (cpuWait <= 0) strike();
    } else if (phase === "rolling") {
      elapsed += dt;
      while (elapsed >= TICK) {
        elapsed -= TICK;
        if (step(balls, TICK, shot, sound)) continue;
        if (online.active) phase = "wait";
        else beginTurn(finishShot(balls, groups, player, shot));
        break;
      }
      draw();
    }
  }
  requestAnimationFrame(frame);
}
newGame(false);
requestAnimationFrame(frame);
