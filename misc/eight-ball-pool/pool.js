import {
  W,
  H,
  border,
  pockets,
  targets as legalTargets,
  TICK,
  STROKE_SECONDS,
  angleTo,
  distance,
  rack,
  canPlace,
  step,
  startShot,
} from "./table.js";
import { planShot, trace } from "./aim.js";
import {
  rivalById,
  canPlaceRule,
  finishRules,
  clockFoul,
  memo as freshMemo,
  KITCHEN_X,
} from "./league.js";
import { say, EMOTES } from "./lines.js";
import * as account from "./account.js";
import { paint } from "./looks.js";
import { setupMenus } from "./menus.js";
import { setupOnline } from "./online.js";
import { setupSpin } from "./spin.js";
import { setupSound, sound } from "./sound.js";
import {
  render,
  advanceRoll,
  ballIcons,
  pocketBall,
  hasDrops,
  clearDrops,
} from "./draw.js";

const $ = (id) => document.getElementById(id);
const table = $("table"),
  power = $("power"),
  shoot = $("shoot");
const menu = $("game");
const home = $("home");
const match = document.querySelector("main");
const rules = $("rules");
const online = setupOnline(receive, showTitle, {
  token: account.token,
  fallback: (request) => newGame("rival", request.rival, true),
});

// The game's base points at the CDN. Resolve sprite references against the page.
for (const use of document.querySelectorAll("use[data-icon]")) {
  use.setAttribute("href", new URL("#" + use.dataset.icon, location.href).href);
}
const spin = setupSpin(aimChanged);
setupSound();
const menus = setupMenus({ playRival, showTitle });
const status = $("status");
const portrait = matchMedia("(max-aspect-ratio: 4/5)");
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");

// The short form of each room's house rule, for the plate on the rail.
const RAIL = {
  pip: "House rules",
  ash: "25 second shot clock",
  tom: "Call your pocket",
  velvet: "Ball in hand behind the line",
  udon: "The 8 goes in your last pocket",
  lucky: "Call it · 25 s clock · behind the line",
};

let elapsed = 0;
let balls, names, groups, player, phase, angle, shot, cpuWait, result;
let stroke = 0;
// mode: local (two players here), rival (a rival played in this browser),
// online (any server table; its kind is in tableMode: duel, rival, stays).
let mode = "local";
let tableMode = null;
let rival = null; // the league rival at this table, if any
let unpaid = false; // an account's rival game played here when the server was out
let houseRules = {};
let lastHole = [null, null];
let memo = freshMemo();
let opening = true; // the break is still to come
let kitchen = false; // this ball in hand stays behind the head string
let deadline = null; // shot clock, epoch ms
let call = null; // the pocket called for this shot
let looks = [null, null];
let queue = [];
let roomCode = null;
let you = 0; // your seat; -1 watching; null at a two-player table here
let before = null; // what was down before the shot, to see what it potted
let shooter = 0;
let wasOpening = false;
let lastInput = performance.now();
let idleSaid = false,
  clockSaid = false;
let reveal = null; // what the winner reveal shows
let lastEmote = 0;
let played = 0; // games against this rival since it was chosen

function shotOptions() {
  return { angle, power: Number(power.value), spin: spin.value };
}

function targets(i = player) {
  return legalTargets(balls, groups[i]);
}
const onEight = (i) => !!groups[i] && targets(i)[0]?.n === 8;
const mine = () => you === null || player === you;
const rivalSeat = () => (rival ? (you === null ? 1 : 1 - Math.max(0, you)) : -1);

// The looks a seat shows: the server's for accounts, your own for your
// seat, the slot defaults for everyone else.
function lookOf(seat) {
  if (seat === you || (mode !== "online" && seat === 0))
    return looks[seat] || account.looks();
  return looks[seat] || { ...account.DEFAULTS, cat: null };
}
// The cloth and balls are the table holder's: yours against the computer,
// seat 0's at a shared table.
const tableLook = () =>
  mode === "online" && tableMode !== "rival" ? lookOf(0) : account.looks();

function clockLeft() {
  if (!deadline || !houseRules.clock) return null;
  return (deadline - Date.now()) / (houseRules.clock * 1000);
}

function draw() {
  if (match.hidden) return;
  const aim = [
    "aim",
    "call",
    "cpu",
    "watch",
    "pending",
    "stroke",
  ].includes(phase)
    ? {
        ...shotOptions(),
        targets: targets(),
        stroke: phase === "stroke" ? stroke : 0,
      }
    : null;
  const look = tableLook();
  const live = !["over", "waiting", "title"].includes(phase);
  render(table, balls, aim, phase === "place", portrait.matches, {
    felt: look.felt,
    balls: look.balls,
    cue: lookOf(player)?.cue,
    rule: rival
      ? RAIL[rival.id]
      : tableMode === "stays"
        ? "Winner stays · 45 s a shot"
        : "",
    kitchen: kitchen && !!houseRules.kitchen,
    call: live ? call : null,
    choosing: phase === "call",
    lastPocket:
      live && houseRules.lastPocket && onEight(player)
        ? lastHole[player]
        : null,
    clock: live ? clockLeft() : null,
  });
}

function nameOf(i) {
  if (i === you && mode === "online") return "You";
  return names[i];
}

function paintSeat(svg, seat) {
  if (seat === rivalSeat()) return paint(svg, { rival: rival.id });
  if (mode === "local" && !rival && seat === 1) return paint(svg, {});
  const look = lookOf(seat);
  paint(svg, look?.cat ? { cat: look.cat } : {});
}

function update(message) {
  status.textContent = message;
  const winner = $("winner");
  winner.hidden = phase !== "over";
  if (!winner.hidden) {
    winner.classList.toggle("first", player === 0);
    paintSeat(winner.querySelector(".portrait"), player);
    winner.querySelector("strong").textContent = result;
    showStamps();
  }
  const icons = ballIcons(tableLook().balls);
  for (const [i, id] of ["left", "right"].entries()) {
    const panel = $(id);
    panel.classList.toggle("active", i === player && phase !== "waiting");
    if (i === player) panel.setAttribute("aria-current", "true");
    else panel.removeAttribute("aria-current");
    paintSeat(panel.querySelector(".portrait"), i);
    const name = document.createElement("strong");
    name.textContent = nameOf(i) || "Open seat";
    const title = lookOf(i)?.title;
    panel.title =
      title && title !== account.DEFAULTS.title && i !== rivalSeat()
        ? account.titleName(title)
        : "";
    const remaining = groups[i] ? targets(i) : [];
    const label = document.createElement("small");
    label.textContent =
      remaining[0]?.n === 8 ? "8 ball" : groups[i] || "Open table";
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
  showQueue();
  const aiming = phase === "aim" || phase === "call";
  $("spin").disabled = power.disabled = !aiming;
  const stays = mode === "online" && tableMode === "stays";
  shoot.disabled =
    !["aim", "call", "place", "over"].includes(phase) ||
    (phase === "over" && (stays || you === -1));
  shoot.textContent =
    phase === "over"
      ? stays
        ? "Next up"
        : rival || mode === "online"
          ? "Rematch"
          : "Replay"
      : phase === "place"
        ? "Place"
        : phase === "call"
          ? "Shoot"
          : "Shoot";
  shoot.classList.toggle("calling", phase === "call");
  $("emote").hidden = !(mode === "online" && tableMode !== "rival");
  const toLeague = $("toLeague");
  toLeague.hidden = !(phase === "over" && rival);
  toLeague.textContent = reveal?.newRival ? "Next room" : "League";
  table.style.cursor = ["aim", "call"].includes(phase)
    ? "crosshair"
    : phase === "place"
      ? "move"
      : "default";
  draw();
}

function showQueue() {
  const strip = $("queue");
  const stays = mode === "online" && tableMode === "stays";
  strip.hidden = !stays || !queue.length;
  if (strip.hidden) return;
  const items = queue.map((q, i) => {
    const li = document.createElement("li");
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("class", "portrait");
    svg.setAttribute("viewBox", "0 0 32 32");
    svg.setAttribute("aria-hidden", "true");
    const use = document.createElementNS("http://www.w3.org/2000/svg", "use");
    use.setAttribute("href", new URL("#cat", location.href).href);
    svg.append(use);
    paint(svg, q.cat ? { cat: q.cat } : {});
    const name = document.createElement("span");
    name.textContent = (i ? "" : "Next: ") + (q.name || "Guest");
    li.append(svg, name);
    return li;
  });
  strip.replaceChildren(...items);
}

// What the winner reveal stamps: coins paid, a rival opened, achievements.
function showStamps() {
  const box = $("stamps");
  const stamps = [];
  const stamp = (text, kind) => {
    const s = document.createElement("span");
    s.className = "stamp " + kind;
    s.textContent = text;
    s.style.setProperty("--i", stamps.length);
    stamps.push(s);
  };
  if (reveal?.pending) stamp("Counting coins…", "wait");
  if (reveal?.paid) stamp("+" + reveal.paid.toLocaleString() + " coins", "coins");
  if (reveal?.newRival) {
    const r = rivalById(reveal.newRival);
    if (r) stamp(r.room + " is open", "room");
  }
  for (const id of reveal?.achievements || [])
    stamp(account.achievement(id)?.name || id, "trophy");
  if (reveal?.note) stamp(reveal.note, "wait");
  box.replaceChildren(...stamps);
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
  lastInput = performance.now();
  draw();
  if (online.active && phase === "aim" && !preview) {
    preview = setTimeout(() => {
      preview = null;
      if (online.active && phase === "aim") online.send("aim", shotOptions());
    }, 65);
  }
}
power.oninput = () => {
  setPower(power.value);
  aimChanged();
};

// Speech bubbles. side: "left", "right" or "queue".
const bubbleTimers = {};
function bubble(side, text, kind = "line") {
  const el = $("say-" + side);
  if (!el || !text) return;
  el.textContent = text;
  el.className = "bubble " + side + " " + kind;
  el.hidden = false;
  clearTimeout(bubbleTimers[side]);
  bubbleTimers[side] = setTimeout(() => (el.hidden = true), 2500);
}
function hideBubbles() {
  for (const side of ["left", "right", "queue"]) {
    clearTimeout(bubbleTimers[side]);
    $("say-" + side).hidden = true;
  }
}
// One line from the rival, if there is one. chance thins out the common
// moments so the room doesn't talk over every shot.
function speak(moment, chance = 1) {
  if (!rival || Math.random() > chance) return;
  bubble(rivalSeat() === 0 ? "left" : "right", say(rival.id, moment));
}

// The rival's reaction to a finished shot: at most one line per shot.
function react(turn, potted) {
  if (!rival || you === -1) return;
  const human = shooter !== rivalSeat();
  if (turn.phase === "over") {
    return speak(turn.player === rivalSeat() ? "youLose" : "youWin");
  }
  const scratch = potted.includes(0) || turn.reason === "Scratch";
  const foul = turn.phase === "place";
  const kept = turn.player === shooter && !foul;
  const events = turn.events || [];
  if (human) {
    if (scratch) return speak("yourScratch");
    if (foul) return speak("yourFoul", 0.8);
    if (turn.reason === "Not the called pocket") return speak("calledMiss");
    if (events.includes("combo")) return speak("yourCombo");
    if (wasOpening) return speak("yourBreak", 0.8);
    if (kept) return speak(onEight(shooter) ? "yourEight" : "yourPot", onEight(shooter) ? 1 : 0.5);
    return speak("yourMiss", 0.5);
  }
  if (scratch) return speak("itsScratch");
  if (foul) return speak("itsMiss", 0.7);
  if (kept) return speak(onEight(shooter) ? "itsEight" : "itsPot", onEight(shooter) ? 1 : 0.5);
  if (onEight(turn.player)) return speak("yourEight");
  speak("itsMiss", 0.5);
}

function showTitle() {
  menu.close();
  rules.close();
  $("picker").close();
  $("emotes").close();
  clearDrops();
  hideBubbles();
  phase = "title";
  deadline = null;
  before = null;
  match.hidden = true;
  home.hidden = false;
  menus.refresh();
  $("cpu").focus({ preventScroll: true });
}

function enterTable() {
  clearDrops();
  menu.close();
  menus.closeAll();
  home.hidden = true;
  match.hidden = false;
  table.focus({ preventScroll: true });
}

// A game in this browser: two players here, or a rival. unpaidGame marks an
// account's rival game when the server could not be reached.
function newGame(kind, rivalId = rival?.id, unpaidGame = false) {
  const again = kind === "rival" && rival?.id === rivalId && played > 0;
  enterTable();
  spin.set();
  hideBubbles();
  balls = rack();
  before = null;
  mode = kind;
  tableMode = null;
  rival = kind === "rival" ? rivalById(rivalId) || rivalById("pip") : null;
  if (!again) played = 0;
  unpaid = kind === "rival" && (unpaidGame || (again && unpaid));
  houseRules = rival ? rival.rules : {};
  memo = freshMemo();
  lastHole = memo.lastHole;
  looks = [null, null];
  queue = [];
  you = rival ? 0 : null;
  names = rival ? ["You", rival.name] : ["Player 1", "Player 2"];
  groups = [null, null];
  reveal = null;
  // The break alternates on rematches.
  beginTurn({ player: rival ? played % 2 : 0, phase: "aim", reason: "Break" });
  opening = true;
  if (rival) speak(again ? "rematch" : "greet");
  played++;
}

function playRival(id) {
  const r = rivalById(id);
  if (!r) return;
  if (account.mode === "account") {
    rival = r;
    played = 0;
    online.connect({ t: "rival", rival: r.id }, r.name + " · " + r.room);
  } else {
    rival = null;
    newGame("rival", r.id);
  }
}

function startClock() {
  deadline = null;
  clockSaid = false;
  idleSaid = false;
  lastInput = performance.now();
  if (mode === "rival" && houseRules.clock && player === you)
    deadline = Date.now() + houseRules.clock * 1000;
}

function beginTurn(turn) {
  spin.set();
  const { reason } = turn;
  player = turn.player;
  phase = turn.phase;
  kitchen = !!turn.kitchen;
  call = null;
  result = "";
  if (reason === "Break") opening = true;
  if (mode !== "online") startClock();
  if (phase === "over") {
    deadline = null;
    const name = nameOf(player);
    result =
      name === "You" || (you !== null && player === you)
        ? "You win!"
        : name + " wins!";
    if (mode === "rival" && player === you) {
      const paid = unpaid ? null : account.guestWin(rival.id);
      reveal = paid
        ? { paid: paid.paid, newRival: paid.newRival }
        : { note: unpaid ? "Played offline · no coins" : null };
    }
    update(result + " · " + reason);
    return;
  }
  if (phase === "waiting") {
    update(
      roomCode
        ? "Waiting for a challenger. Table code " + roomCode + "."
        : "Waiting for a challenger to sit down…",
    );
    return;
  }
  const watching = mode === "online" && player !== you;
  const rule = (text) => (reason ? reason + " · " : "") + text;
  if (mode === "rival" && player === rivalSeat()) {
    cpuTurn();
    update(rule(rival.name + " is lining up…"));
    return;
  }
  if (phase === "place") {
    if (watching) {
      phase = "wait";
      update(rule(nameOf(player) + " is placing the cue ball."));
      return;
    }
    const who = mine() && you !== null ? "" : nameOf(player) + ", ";
    const where = kitchen && houseRules.kitchen ? " behind the line" : "";
    update(rule(who + "tap to move the cue ball" + where + ", then press Place."));
    return;
  }
  const cue = balls[0];
  const nearest = targets().sort(
    (a, b) => distance(cue, a) - distance(cue, b),
  )[0];
  angle = angleTo(cue, nearest);
  setPower(reason === "Break" ? 85 : 48);
  if (watching) {
    phase = "watch";
    update(rule(nameOf(player) + " to shoot"));
    return;
  }
  const action =
    you === null ? nameOf(player) + " to shoot" : "Your turn";
  const extra =
    houseRules.lastPocket && onEight(player) && lastHole[player] !== null
      ? " · The 8 goes in the marked pocket."
      : houseRules.call && !opening
        ? " · You'll call a pocket."
        : "";
  update(rule(action + extra));
}

// The computer's turn in this browser: where to put the cue with ball in
// hand, then the plan, the call and a moment's thought.
function cpuTurn() {
  const only =
    houseRules.lastPocket && onEight(player) ? lastHole[player] : null;
  const steady = { aim: 0, power: 0 };
  if (phase === "place") {
    let best = planShot(balls, targets(), steady, only, () => 0.5).score;
    let spot = { x: balls[0].x, y: balls[0].y };
    for (let x = 25; x < W; x += 50)
      for (let y = 25; y < H; y += 50) {
        const p = { x, y };
        if (!canPlaceRule(balls, p, houseRules, kitchen)) continue;
        Object.assign(balls[0], p);
        const score = planShot(balls, targets(), steady, only, () => 0.5).score;
        if (score < best) {
          best = score;
          spot = p;
        }
      }
    Object.assign(balls[0], spot);
  }
  let plan;
  if (opening) {
    const head = balls.find((b) => b.n === 1) || balls[1];
    plan = {
      angle: angleTo(balls[0], head) + (Math.random() - 0.5) * 0.01,
      power: 92,
      pocket: null,
    };
  } else plan = planShot(balls, targets(), rival.skill, only);
  phase = "cpu";
  cpuWait = 1.1 + Math.random() * 0.5;
  angle = plan.angle;
  call = houseRules.call && !opening ? plan.pocket : null;
  setPower(plan.power);
}

// The pocket the aim line sends the object ball toward, to start a call.
function predictPocket() {
  const cue = balls[0];
  const { end, hit } = trace(balls, cue, angle);
  if (!hit) return 0;
  const heading = angleTo(end, hit);
  let best = 0,
    score = Infinity;
  pockets.forEach((p, i) => {
    const off = Math.abs(
      Math.atan2(Math.sin(angleTo(hit, p) - heading), Math.cos(angleTo(hit, p) - heading)),
    );
    const s = off * 400 + distance(hit, p) * 0.2;
    if (s < score) {
      score = s;
      best = i;
    }
  });
  return best;
}

function strike() {
  shooter = player;
  wasOpening = opening;
  before = balls.map((b) => b.down);
  deadline = null;
  phase = "stroke";
  stroke = 0;
  const callText =
    call !== null && houseRules.call && !opening
      ? " · " + pocketName(call)
      : "";
  update(
    (you !== null && player === you
      ? "Your shot"
      : nameOf(player) + "’s shot") + callText,
  );
}

const POCKET_NAMES = [
  "top left corner",
  "top side",
  "top right corner",
  "bottom left corner",
  "bottom side",
  "bottom right corner",
];
function pocketName(i) {
  // Upright tables turn the names with them.
  if (!portrait.matches) return POCKET_NAMES[i];
  return [
    "top right corner",
    "right side",
    "bottom right corner",
    "top left corner",
    "left side",
    "bottom left corner",
  ][i];
}

function impact() {
  const { angle, power, spin } = shotOptions();
  sound("cue", 0.25 + power * 0.0075, balls[0].x);
  shot = startShot(balls, groups[player], angle, power, spin);
  if (call !== null) shot.call = call;
  phase = "rolling";
}

// A shot finished in this browser.
function settle() {
  const turn = finishRules(
    balls,
    groups,
    player,
    shot,
    houseRules,
    memo,
    opening,
  );
  opening = false;
  react(turn, shot.potted);
  beginTurn(turn);
}

// What a server state means for the rival's lines, after a shot rolled.
function potsSince(next) {
  if (!before) return [];
  return next
    .filter((b, n) => b?.down && !before[n])
    .map((b) => b.n);
}

function receive(m) {
  switch (m.t) {
    case "state": {
      const fresh = match.hidden || m.reason === "Break";
      if (fresh) enterTable();
      const previousPhase = phase;
      const shotRolled = before !== null;
      mode = "online";
      tableMode = m.mode || (m.rival ? "rival" : m.queue?.length ? "stays" : "duel");
      if (m.rival) rival = rivalById(m.rival);
      else rival = null;
      you = Number.isInteger(m.you) ? m.you : m.seat;
      houseRules = m.rules || {};
      looks = Array.isArray(m.looks) ? m.looks : [null, null];
      queue = Array.isArray(m.queue) ? m.queue : [];
      roomCode = m.code || null;
      names = Array.isArray(m.names)
        ? [0, 1].map((i) => m.names[i] || "")
        : m.seat === 0
          ? ["You", "Opponent"]
          : ["Opponent", "You"];
      const potted = shotRolled && Array.isArray(m.balls) ? potsSince(m.balls) : [];
      balls = Array.isArray(m.balls) ? m.balls : rack();
      groups = Array.isArray(m.groups) ? m.groups : [null, null];
      lastHole = Array.isArray(m.lastHole) ? m.lastHole : [null, null];
      if (shotRolled) opening = false;
      before = null;
      deadline = Number.isFinite(m.deadline) ? m.deadline : null;
      clockSaid = idleSaid = false;
      lastInput = performance.now();
      if (m.reason === "Break" && m.phase !== "over") {
        reveal = null;
        hideBubbles();
        if (rival) speak(previousPhase === "over" ? "rematch" : "greet");
      } else if (shotRolled)
        react({ ...m, events: m.events || [] }, potted);
      if (m.phase === "over" && previousPhase !== "over") {
        // Accounts hear from 55GMS a moment later ({t:"you"}).
        const counted = account.mode === "account" && you >= 0 && looks[you];
        if (!reveal && counted) reveal = { pending: true };
      }
      beginTurn(m);
      break;
    }
    case "aim":
    case "shot":
      spin.set(m.spin);
      angle = m.angle;
      setPower(m.power);
      call = Number.isInteger(m.call) ? m.call : call;
      if (m.t === "shot") strike();
      else draw();
      break;
    case "rematch":
      status.textContent =
        result + " · " + (names[1 - you] || "Your opponent") + " wants a rematch.";
      break;
    case "emote": {
      if (!EMOTES[m.e]) break;
      const self = m.seat === you && performance.now() - lastEmote < 3000;
      if (self) break;
      bubble(m.seat === 0 ? "left" : m.seat === 1 ? "right" : "queue", EMOTES[m.e], "emote");
      sound("emote");
      break;
    }
    case "you":
      account.applyYou(m);
      reveal = {
        paid: Number(m.paid) || 0,
        newRival: m.newRival || null,
        achievements: Array.isArray(m.achievements) ? m.achievements : [],
      };
      if (reveal.newRival || reveal.achievements.length) sound("unlock");
      if (phase === "over") update(status.textContent);
      break;
  }
}

shoot.onclick = () => {
  lastInput = performance.now();
  if (phase === "aim" && mine() && houseRules.call && !opening && call === null) {
    // Call-pocket rules: name the pocket before the shot goes.
    phase = "call";
    call = predictPocket();
    update("Tap the pocket you're calling, then Shoot. Now: " + pocketName(call) + ".");
    return;
  }
  if (online.active) {
    if (phase === "over") {
      if (tableMode === "stays") return;
      online.send("rematch");
      shoot.disabled = true;
      status.textContent =
        result + (tableMode === "rival" ? " · Racking…" : " · Waiting for opponent…");
      return;
    }
    if (phase === "place") {
      if (!canPlaceRule(balls, balls[0], houseRules, kitchen)) return;
      online.send("place", { x: balls[0].x, y: balls[0].y });
    } else if (phase === "aim" || phase === "call") {
      const fields = shotOptions();
      if (houseRules.call && !opening) fields.call = call;
      online.send("shoot", fields);
    }
    phase = phase === "place" ? "wait" : "pending";
    deadline = null;
    update("Sending move…");
    return;
  }
  if (phase === "over") newGame(mode, rival?.id);
  else if (phase === "place") {
    if (!canPlaceRule(balls, balls[0], houseRules, kitchen)) {
      status.textContent = "The cue ball has to go behind the line.";
      return;
    }
    beginTurn({ player, phase: "aim", reason: "Cue ball placed" });
  } else if (phase === "aim" || phase === "call") strike();
};
$("menu").onclick = () => {
  $("heading").textContent =
    result ||
    (online.active
      ? rival
        ? rival.room
        : tableMode === "stays"
          ? "Winner Stays"
          : "Online match"
      : rival
        ? rival.room
        : "Game menu");
  $("again").hidden = $("title").hidden = online.active;
  $("leave").hidden = !online.active;
  $("leave").textContent =
    tableMode === "stays" ? "Leave the table" : "Leave online match";
  menu.showModal();
};
$("close").onclick = () => menu.close();
$("again").onclick = () => newGame(mode, rival?.id);
$("title").onclick = showTitle;
$("how").onclick = $("rulesButton").onclick = () => rules.showModal();
$("local").onclick = () => newGame("local");
$("toLeague").onclick = () => {
  const next = reveal?.newRival;
  if (online.active) online.leave();
  else showTitle();
  menus.league(next);
};
$("emote").onclick = () => $("emotes").showModal();
for (const button of document.querySelectorAll("#emotes [data-e]")) {
  button.onclick = () => {
    $("emotes").close();
    const now = performance.now();
    if (now - lastEmote < 2000) return;
    lastEmote = now;
    const e = button.dataset.e;
    online.send("emote", { e });
    bubble(you === 0 ? "left" : you === 1 ? "right" : "queue", EMOTES[e], "emote");
    sound("emote");
  };
}

function tablePoint(event) {
  const rect = table.getBoundingClientRect();
  const u = (event.clientX - rect.left) / rect.width;
  const v = (event.clientY - rect.top) / rect.height;
  return {
    x: (portrait.matches ? v : u) * (W + 2 * border) - border,
    y: (portrait.matches ? 1 - u : v) * (H + 2 * border) - border,
  };
}

function point(event) {
  if (!["place", "aim", "call"].includes(phase)) return;
  lastInput = performance.now();
  const p = tablePoint(event);
  if (phase === "call") {
    call = pockets.reduce(
      (a, q, i) => (distance(p, q) < distance(p, pockets[a]) ? i : a),
      0,
    );
    status.textContent =
      "Calling the " + pocketName(call) + ". Shoot when ready.";
    draw();
    return;
  }
  if (phase === "place") {
    if (canPlaceRule(balls, p, houseRules, kitchen)) Object.assign(balls[0], p);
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
  if (table.hasPointerCapture(e.pointerId) && phase !== "call") point(e);
};

const dialogs = () =>
  [...document.querySelectorAll("dialog")].some((d) => d.open);
window.addEventListener("keydown", (e) => {
  if (dialogs()) return;
  lastInput = performance.now();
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
  if (
    e.code === "KeyS" &&
    !e.ctrlKey &&
    !e.metaKey &&
    !e.altKey &&
    phase === "aim"
  )
    return $("spin").click();
  if (e.key === "Escape") {
    if (phase === "call") {
      phase = "aim";
      call = null;
      return update("Call cancelled. Aim again, then Shoot.");
    }
    return $("menu").click();
  }
  if (!["aim", "place", "call"].includes(phase)) return;
  if (e.code === "Space" && e.target.tagName !== "BUTTON") {
    e.preventDefault();
    if (!e.repeat) shoot.click();
    return;
  }
  if (!e.key.startsWith("Arrow")) return;
  e.preventDefault();
  const x = Number(e.key === "ArrowRight") - Number(e.key === "ArrowLeft");
  const y = Number(e.key === "ArrowDown") - Number(e.key === "ArrowUp");
  if (phase === "call") {
    call = (call + x + y + 6) % 6;
    status.textContent =
      "Calling the " + pocketName(call) + ". Space to shoot, Esc to re-aim.";
  } else if (phase === "place") {
    const p = {
      x: balls[0].x + 5 * (portrait.matches ? y : x),
      y: balls[0].y + 5 * (portrait.matches ? -x : y),
    };
    if (canPlaceRule(balls, p, houseRules, kitchen)) Object.assign(balls[0], p);
  } else {
    angle += x * (e.shiftKey ? 0.001 : 0.006);
    setPower(Number(power.value) - y * 2);
  }
  aimChanged();
});
window.addEventListener("resize", draw);
account.onChange(() => {
  if (!match.hidden && phase) update(status.textContent);
});

// A shot clock that ran out on a game in this browser.
function clockRanOut() {
  deadline = null;
  const turn = clockFoul(player, houseRules);
  if (turn.kitchen && balls[0].x > KITCHEN_X) {
    // clockFoul leaves the cue where it was; ball in hand starts behind
    // the line, like finishRules' foul spots.
    for (let i = 0; i < 12; i++) {
      const spot = { x: 120 + (i % 3) * 64, y: 90 + Math.floor(i / 3) * 107 };
      if (canPlace(balls, spot)) {
        Object.assign(balls[0], spot);
        break;
      }
    }
  }
  speak("yourFoul");
  beginTurn(turn);
}

let previous = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - previous) / 1000);
  previous = now;
  const paused = !online.active && dialogs();
  if (!paused && !match.hidden) {
    const yours = ["aim", "place", "call"].includes(phase) && mine();
    if (deadline && yours) {
      const left = deadline - Date.now();
      if (left <= 8000 && !clockSaid) {
        clockSaid = true;
        speak("clockLow");
      }
      if (left <= 0 && mode === "rival") clockRanOut();
    }
    if (rival && yours && you !== -1 && !idleSaid && now - lastInput > 20000) {
      idleSaid = true;
      speak("idle");
    }
    if (phase === "cpu") {
      cpuWait -= dt;
      if (cpuWait <= 0) strike();
    } else if (phase === "stroke") {
      stroke += dt / STROKE_SECONDS;
      if (stroke < 1) draw();
      else {
        elapsed = (stroke - 1) * STROKE_SECONDS;
        impact();
      }
    } else if (phase === "rolling") elapsed += dt;
    if (phase === "rolling") {
      while (elapsed >= TICK) {
        elapsed -= TICK;
        const count = shot.potted.length;
        const rolling = step(balls, TICK, shot, sound);
        advanceRoll(balls, TICK);
        for (let i = count; i < shot.potted.length; i++)
          pocketBall(balls[shot.potted[i]]);
        if (rolling) continue;
        if (online.active) phase = "wait";
        else settle();
        break;
      }
      draw();
    } else if (
      hasDrops() ||
      (deadline && !reducedMotion.matches) ||
      (deadline && Math.floor(now / 250) !== Math.floor((now - dt * 1000) / 250)) ||
      ((call !== null || phase === "call") && !reducedMotion.matches)
    )
      draw();
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

account.loadCatalogue();
account.init();
