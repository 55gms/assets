// Last Stop Blackjack: the station, its boards, and the table. Accounts
// and guests are sorted out in account.js, tables are run by play.js,
// the boards are built by menu.js.
import { logo, host as hostSprite, avatar, feltTint } from "./pixels.js";
import { stopById } from "./table.js";
import { say as pick } from "./lines.js";
import * as sound from "./sound.js";
import * as account from "./account.js";
import { createMenu } from "./menu.js";
import { createTable } from "./play.js";

const $ = (s) => document.querySelector(s);
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
const fmt = (n) => Math.floor(n).toLocaleString("en-US");
const main = $("main"),
  ticket = $("#ticket"),
  arrive = $("#arrive"),
  notice = $("#notice"),
  board = $("#board");
const calm = matchMedia("(prefers-reduced-motion: reduce)");
const still = () => calm.matches;
const paused = () => ticket.open || arrive.open || notice.open || main.hidden;
async function gate() {
  while (paused()) await sleep(100);
}

const HOSTS = {
  ollie: "Ollie, conductor",
  marguerite: "Marguerite, chef",
  pell: "Pell, postmaster",
  dot: "Dot, night porter",
  ghost: "The ghost conductor",
  stationmaster: "The Stationmaster",
};

$("h1").append(logo());
const greeter = hostSprite("ollie", true);
$("#host").append(greeter.canvas);
for (const [x, y] of [
  [39, 19],
  [52, 24],
  [61, 17],
  [71, 29],
  [76, 20],
  [66, 43],
  [44, 47],
  [57, 52],
  [81, 56],
]) {
  const glint = document.createElement("i");
  glint.style.cssText =
    "left:" + x + "%;top:" + y + "%;animation-delay:-" + x / 7 + "s";
  $("#lights").append(glint);
}

// Little paper slips that drop in from the top and leave by themselves.
function toast(text, face = null, heading = "") {
  const slip = document.createElement("div");
  slip.className = "toast";
  if (face) slip.append(face);
  const words = document.createElement("div");
  if (heading) {
    const b = document.createElement("b");
    b.textContent = heading;
    words.append(b);
  }
  const p = document.createElement("span");
  p.textContent = text;
  words.append(p);
  slip.append(words);
  $("#toasts").append(slip);
  setTimeout(() => slip.classList.add("gone"), face ? 5200 : 3200);
  setTimeout(() => slip.remove(), face ? 5600 : 3600);
}

function signIn() {
  const to = location.origin + "/login";
  try {
    window.top.location.href = to;
  } catch {
    location.href = to;
  }
}

const table = createTable({
  main,
  gate,
  calm: still,
  onEnd(text) {
    station(true);
    if (text) tell("Left the table", text);
  },
  onNewStop(id) {
    const stop = stopById(id);
    const face = hostSprite(stop.host);
    face.frame(0, 1, true);
    toast(
      pick(stop.host, "newStop"),
      face.canvas,
      "New table unlocked: " + stop.name,
    );
    sound.unlockStop();
  },
  onStamp(id) {
    const a = account.catalogue.achievements.find((x) => x.id === id);
    toast(
      a?.reward ? "+" + fmt(a.reward) + " chips" : a?.text || "",
      null,
      "Achievement unlocked: " + (a?.name || id),
    );
    sound.stamp();
  },
});

const menu = createMenu({
  board: boardTrain,
  toast: (text) => toast(text),
  signIn,
});

function tell(heading, text) {
  $("#notice h2").textContent = heading;
  $("#notice-text").textContent = text;
  if (!notice.open) notice.showModal();
}
$("#notice button").onclick = () => notice.close();

// Board a table: a ticket for the stop first, when we know which stop.
let boarding = null;
function boardTrain(opts) {
  if (opts.kind === "join" || opts.kind === "race" || opts.race)
    return go(opts);
  boarding = opts;
  const stop = stopById(opts.stop);
  const face = hostSprite(stop.host);
  face.frame(0, 0, true);
  $("#arrive-face").replaceChildren(face.canvas);
  $("#arrive-name").textContent = stop.name;
  $("#arrive-host").textContent = "Dealer: " + HOSTS[stop.host];
  $("#arrive-limits").textContent =
    "Bets " + fmt(stop.min) + " to " + fmt(stop.max);
  $("#arrive-twist").textContent = stop.twist;
  $("#arrive-kind").textContent =
    opts.kind === "solo"
      ? "Solo game"
      : opts.kind === "host"
        ? "Private multiplayer table · you get a code to share"
        : "Multiplayer table";
  arrive.showModal();
  $("#arrive-go").focus();
}
$("#arrive-go").onclick = () => {
  arrive.close();
  if (boarding) go(boarding);
  boarding = null;
};
$("#arrive-back").onclick = () => {
  arrive.close();
  boarding = null;
};
function go(opts) {
  station(false);
  sound.whistle();
  table.start(opts);
}

function station(show) {
  main.hidden = show;
  $("#pause").hidden = show;
  $("#station").hidden = !show;
  if (show) {
    table.leave();
    $("#hello").textContent = pick("ollie", "station");
  }
}

// The strip under the logo: who is riding and what they have.
function who() {
  const p = account.profile;
  const strip = $("#who");
  if (!p) return strip.replaceChildren();
  const id = document.createElement("div");
  id.className = "id";
  const name = document.createElement("b");
  name.textContent = p.handle ? "@" + p.handle : "Guest";
  const title = document.createElement("small");
  title.textContent = account.titleName(account.equipped("title"));
  const chips = document.createElement("span");
  chips.textContent = fmt(p.chips) + " chips";
  id.append(name, title, chips);
  const parts = [avatar(account.equipped("avatar")), id];
  if (p.daily?.ready) {
    const b = document.createElement("button");
    b.className = "daily";
    b.textContent = "Claim daily reward";
    b.onclick = async () => {
      b.disabled = true;
      try {
        const granted = await account.daily();
        const streak = account.profile.daily?.streak || 1;
        sound.stamp();
        toast(
          "+" +
            fmt(granted) +
            " chips" +
            (streak > 1 ? " · " + streak + " days in a row" : ""),
          null,
          "Daily reward claimed",
        );
      } catch {
        toast("Couldn't claim the daily reward. Try again later.");
      }
    };
    parts.push(b);
  }
  if (account.mode !== "account") {
    const b = document.createElement("button");
    b.className = "link";
    b.textContent = "Sign in to keep your chips";
    b.onclick = signIn;
    parts.push(b);
  }
  strip.replaceChildren(...parts);
}

// The cloth takes the colour of the equipped felt.
function felt() {
  const tint = feltTint(account.equipped("felt"));
  main.classList.toggle("tinted", !!tint);
  if (tint) main.style.setProperty("--tint", tint);
}

account.onChange(() => {
  who();
  felt();
  table.refresh();
});

let tick = 0;
setInterval(() => {
  if (calm.matches || ticket.open || document.hidden) return;
  tick++;
  if (main.hidden) greeter.frame(tick, 0);
  else table.frame(tick);
}, 125);
calm.addEventListener?.("change", () => {
  greeter.frame(0, 0, calm.matches);
  table.still();
});

board.onclick = () => menu.soloLine();
$("#go-shared").onclick = () => menu.sharedLine();
$("#go-race").onclick = () => menu.race();
$("#go-shop").onclick = () => menu.shop();
$("#go-stamps").onclick = () => menu.stamps();
$("#go-ranks").onclick = () => menu.ranks();

function modal(rules) {
  $("#heading").textContent = rules ? "House rules" : "Paused";
  $("#ticket article").hidden = !rules;
  $("#resume").textContent = rules ? "Back" : "Resume";
  $("#ticket [data-rules]").hidden = rules;
  $("#exit").hidden = rules;
  if (!ticket.open) ticket.showModal();
}
$("#pause").onclick = () => modal(false);
document
  .querySelectorAll("[data-rules]")
  .forEach((b) => (b.onclick = () => modal(true)));
function back() {
  if (!main.hidden && !$("#ticket article").hidden) modal(false);
  else ticket.close();
}
ticket.oncancel = (e) => {
  e.preventDefault();
  back();
};
$("#resume").onclick = back;
$("#exit").onclick = () => {
  ticket.close();
  station(true);
};

document.addEventListener("keydown", (e) => {
  if (ticket.open || arrive.open || notice.open) return;
  if (e.altKey || e.ctrlKey || e.metaKey || e.repeat) return;
  if (e.target.closest?.("input")) return;
  if (!$("#panel").hidden) {
    if (e.key === "Escape") {
      e.preventDefault();
      menu.close();
    }
    return;
  }
  if (e.key.startsWith("Arrow")) {
    const choices = Array.from(
      document.querySelectorAll(
        main.hidden ? "nav button:enabled" : "#actions button:enabled",
      ),
    );
    if (!choices.length) return;
    e.preventDefault();
    const current = choices.indexOf(document.activeElement);
    const step = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : -1;
    choices[
      current < 0 ? 0 : (current + step + choices.length) % choices.length
    ].focus();
    return;
  }
  if (main.hidden) return;
  const action = Array.from($("#actions").querySelectorAll("button")).find(
    (button) =>
      !button.disabled &&
      button.getAttribute("aria-keyshortcuts") === e.key.toUpperCase(),
  );
  if (action) action.click();
  if (e.key === "Escape") {
    e.preventDefault();
    modal(false);
  }
});
document.addEventListener(
  "click",
  (e) => {
    if (e.target.closest("button")) {
      sound.unlock();
      if (sound.enabled) sound.click();
    }
  },
  true,
);
function audio() {
  $("#audio").setAttribute("aria-pressed", sound.enabled);
}
$("#audio").onclick = () => {
  sound.toggle();
  audio();
};
audio();

Promise.allSettled([
  ...["express", "felt"].map((name) => {
    const img = new Image();
    img.src = name + ".webp";
    return img.decode();
  }),
  account.loadCatalogue().then(() => account.init()),
]).then(() => {
  station(true);
  who();
  felt();
  board.textContent = "Play solo";
  for (const b of document.querySelectorAll("nav button")) b.disabled = false;
});
