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
import { render, sprites, pocketBall, hasDrops, clearDrops } from "./draw.js";

const $ = (id) => document.getElementById(id);
const table = $("table"),
  power = $("power"),
  shoot = $("shoot");
const menu = $("game");
const home = $("home");
const match = document.querySelector("main");
const rules = $("rules");
const online = setupOnline(receive, showTitle);

// The game's base points at the CDN. Resolve sprite references against the page.
for (const use of document.querySelectorAll("use[data-icon]")) {
  use.setAttribute("href", new URL("#" + use.dataset.icon, location.href).href);
}
const sounds = document.querySelectorAll(".sound");
const rival = "Lucky";
const icons = sprites.map((sprite) => sprite.toDataURL());
let vsComputer = false;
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
for (const button of sounds) {
  button.onclick = () => {
    muted = !muted;
    for (const control of sounds)
      control.setAttribute("aria-pressed", String(!muted));
    enableAudio();
    sound(720, 0.5);
  };
}

function targets(i = player) {
  return legalTargets(balls, groups[i]);
}

function draw() {
  if (match.hidden) return;
  const aim = ["aim", "cpu", "watch"].includes(phase)
    ? { angle, power: Number(power.value), targets: targets() }
    : null;
  render(table, balls, aim, phase === "place", portrait.matches);
}

function update(message) {
  status.textContent = message;
  const winner = $("winner");
  winner.hidden = phase !== "over";
  if (!winner.hidden) {
    winner.classList.toggle("first", player === 0);
    winner.querySelector("strong").textContent = result;
  }
  for (const [i, id] of ["left", "right"].entries()) {
    const panel = $(id);
    panel.classList.toggle("active", i === player);
    if (i === player) panel.setAttribute("aria-current", "true");
    else panel.removeAttribute("aria-current");
    const name = document.createElement("strong");
    name.textContent = names[i];
    const remaining = groups[i] ? targets(i) : [];
    const onEight = remaining[0]?.n === 8;
    const label = document.createElement("small");
    label.textContent = onEight ? "8 ball" : groups[i] || "Open table";
    const row = document.createElement("div");
    row.className = "balls";
    // Leave a hole in the rack for each ball that's been sunk.
    for (let slot = 0; slot < 7; slot++) {
      const ball = remaining.find((b) =>
        b.n === 8 ? slot === 3 : (b.n - 1) % 8 === slot,
      );
      if (!ball) {
        row.append(document.createElement("i"));
        continue;
      }
      const icon = document.createElement("img");
      icon.src = icons[ball.n];
      icon.alt = String(ball.n);
      row.append(icon);
    }
    panel.querySelector(".score").replaceChildren(name, label, row);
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
  power.style.setProperty(
    "--power",
    ((power.value - power.min) / (power.max - power.min)) * 100 + "%",
  );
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

function showTitle() {
  menu.close();
  rules.close();
  clearDrops();
  phase = "title";
  match.hidden = true;
  home.hidden = false;
  $("cpu").focus({ preventScroll: true });
}

function enterTable() {
  clearDrops();
  menu.close();
  home.hidden = true;
  match.hidden = false;
  table.focus({ preventScroll: true });
}

function newGame(local) {
  enterTable();
  enableAudio();
  sound(580, 0.55);
  balls = rack();
  vsComputer = !local;
  names = local ? ["Player 1", "Player 2"] : ["You", rival];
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
  if (vsComputer && player === 1) {
    const plan = planShot(balls, targets());
    phase = "cpu";
    cpuWait = 1.15;
    angle = plan.angle;
    setPower(plan.power);
    update(reason + " · " + rival + " is aiming…");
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
      if (match.hidden || m.reason === "Break") enterTable();
      vsComputer = false;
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
  if (phase === "over") newGame(!vsComputer);
  else if (phase === "place")
    beginTurn({ player, phase: "aim", reason: "Cue ball placed" });
  else if (phase === "aim") strike();
};
$("menu").onclick = () => {
  $("heading").textContent =
    result || (online.active ? "Online match" : "Game menu");
  $("again").hidden = $("title").hidden = online.active;
  $("leave").hidden = !online.active;
  menu.showModal();
};
$("close").onclick = () => menu.close();
$("again").onclick = () => newGame(!vsComputer);
$("title").onclick = showTitle;
$("how").onclick = $("rulesButton").onclick = () => rules.showModal();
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
  if ($("lobby").open || menu.open || rules.open) return;
  if (!home.hidden) {
    const buttons = Array.from(home.querySelectorAll("nav button"));
    const i = buttons.indexOf(document.activeElement);
    if (["ArrowUp", "ArrowDown"].includes(e.key)) {
      e.preventDefault();
      const next = i < 0 ? 0 : i + (e.key === "ArrowUp" ? -1 : 1);
      buttons[(next + buttons.length) % buttons.length].focus();
    }
    return;
  }
  if (e.key === "Escape") return $("menu").click();
  if (!["aim", "place"].includes(phase)) return;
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
        const before = shot.potted.length;
        const rolling = step(balls, TICK, shot, sound);
        for (let i = before; i < shot.potted.length; i++)
          pocketBall(balls[shot.potted[i]]);
        if (rolling) continue;
        if (online.active) phase = "wait";
        else beginTurn(finishShot(balls, groups, player, shot));
        break;
      }
      draw();
    }
    if (phase !== "rolling" && hasDrops()) draw();
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
