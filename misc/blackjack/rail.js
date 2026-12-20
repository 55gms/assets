import { logo, conductor, playingCard as card } from "./pixels.js";
import * as sound from "./sound.js";
const $ = (s) => document.querySelector(s);
const board = $("#board"),
  main = $("main"),
  ticket = $("#ticket"),
  actions = $("#actions");
const calm = matchMedia("(prefers-reduced-motion: reduce)");
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
let bank = Number(localStorage.getItem("rail.bank")) || 500;
if (bank < 1) bank = 500;
let stake = Math.min(10, Math.floor(bank)),
  running = false,
  shoe = [],
  hands = [],
  house = [],
  hidden = false,
  active = -1;
$("h1").append(logo());
const host = conductor(true),
  dealerSprite = conductor();
$("#host").append(host.canvas);
$("#porter").append(dealerSprite.canvas);
let tick = 0,
  expression = 0;
setInterval(() => {
  if (calm.matches || ticket.open || document.hidden) return;
  tick++;
  if (main.hidden) host.frame(tick, 0);
  else dealerSprite.frame(tick, expression);
}, 125);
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
const value = (c) => Math.min(10, (c % 13) + 1);
function score(cards) {
  const low = cards.reduce((s, c) => s + value(c), 0);
  const soft = low <= 11 && cards.some((c) => value(c) === 1);
  return { total: low + (soft ? 10 : 0), soft, low };
}
const total = (cards) => score(cards).total;
function shuffle() {
  shoe = Array.from({ length: 312 }, (_, i) => i % 52);
  for (let i = shoe.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shoe[i], shoe[j]] = [shoe[j], shoe[i]];
  }
}
function money() {
  $("#bank").textContent = bank;
  $("#bet").textContent = hands.length
    ? hands.reduce((n, h) => n + h.bet, 0)
    : stake;
}
function say(line, mood = 0) {
  $("#quip").textContent = line;
  expression = mood;
  dealerSprite.frame(calm.matches ? 0 : tick, mood);
}
function row(cards, label, selected = false, down = false) {
  const el = document.createElement("section");
  el.className = "row" + (selected ? " selected" : "");
  const visible = down ? cards.slice(0, 1) : cards;
  const { total, low, soft } = score(visible);
  const text = document.createElement("span");
  text.textContent =
    label + "  " + (soft && total < 21 && !down ? low + " / " : "") + total;
  el.append(text);
  cards.forEach((c, i) => {
    const face = card(down && i === 1 ? null : c);
    const spread = Math.min(
      78,
      (hands.length > 1 && cards !== house ? 115 : 235) /
        Math.max(1, cards.length - 1),
    );
    face.style.left =
      "calc(50% + " + (i - (cards.length - 1) / 2) * spread + "%)";

    el.append(face);
  });
  return el;
}
function render() {
  money();
  $("#house").replaceChildren(
    ...(house.length ? [row(house, "Dealer", false, hidden)] : []),
  );
  $("#hands").replaceChildren(
    ...hands.map((h, i) =>
      row(
        h.cards,
        h.outcome ?? (hands.length > 1 ? "Hand " + (i + 1) + " ·" : "You"),
        active === i,
      ),
    ),
  );
}
async function wait(ms) {
  await sleep(calm.matches ? 60 : ms);
  while (ticket.open || main.hidden) await sleep(100);
}
async function draw(cards) {
  cards.push(shoe.pop());
  sound.deal();
  render();
  const i = hands.findIndex((h) => h.cards === cards);
  const parent = i < 0 ? $("#house").firstChild : $("#hands").children[i];
  parent.lastChild.classList.add("slide");
  await wait(350);
}
const shortcuts = { Hit: "H", Stand: "S", Double: "D", Split: "P" };
function choose(options) {
  return new Promise((resolve) => {
    actions.replaceChildren();
    for (const [label, style, disabled] of options) {
      const b = document.createElement("button");
      b.textContent = label;
      if (shortcuts[label]) {
        b.setAttribute("aria-keyshortcuts", shortcuts[label]);
        b.title = label + " (" + shortcuts[label] + ")";
      }
      b.className = style || "";
      b.disabled = !!disabled;
      b.onclick = () => {
        actions.replaceChildren();
        resolve(label);
      };
      actions.append(b);
    }
  });
}
function message(text, style = "") {
  const result = $("#result");
  result.textContent = text;
  result.className = style;
}
async function betting() {
  hands = [];
  house = [];
  active = -1;
  stake = Math.min(stake, Math.floor(bank));
  render();
  say("Tickets, please.");
  message("Blackjack pays 3:2");
  $("#house").append(card(null));
  $("#hands").textContent = "Place your bet";
  while (true) {
    const choice = await choose([
      ["Clear", "", !stake],
      ...[1, 5, 25, 100].map((n) => ["+" + n, "chip", stake + n > bank]),
      ["Deal", "red", !stake],
    ]);
    if (choice === "Deal") break;
    stake = choice === "Clear" ? 0 : stake + Number(choice);
    money();
  }
}
async function playHands() {
  for (active = 0; active < hands.length; active++) {
    const h = hands[active];
    if (h.cards.length === 1) await draw(h.cards);
    if (hands.length === 2 && value(h.cards[0]) === 1) continue;
    while (total(h.cards) < 21) {
      render();
      say(total(h.cards) >= 17 ? "One more stop?" : "Your call.");
      message(hands.length === 2 ? "Hand " + (active + 1) + " of 2" : "");
      const canRaise = h.cards.length === 2 && bank >= h.bet;
      const choice = await choose([
        ["Hit", "red"],
        ["Stand"],
        ["Double", "", !canRaise],
        [
          "Split",
          "",
          !canRaise ||
            hands.length > 1 ||
            value(h.cards[0]) !== value(h.cards[1]),
        ],
      ]);
      if (choice === "Stand") break;
      if (choice === "Split") {
        bank -= h.bet;
        hands.push({ cards: [h.cards.pop()], bet: h.bet });
        await draw(h.cards);
        if (value(h.cards[0]) === 1) break;
        continue;
      }
      if (choice === "Double") {
        bank -= h.bet;
        h.bet *= 2;
      }
      await draw(h.cards);
      if (choice === "Double") break;
    }
  }
}
async function round() {
  if (shoe.length < 80) shuffle();
  bank -= stake;
  hands = [{ cards: [], bet: stake }];
  house = [];
  hidden = true;
  active = -1;
  message("");
  say("Next stop, 21.");
  for (let i = 0; i < 2; i++) {
    await draw(hands[0].cards);
    await draw(house);
  }
  const natural = total(hands[0].cards) === 21,
    dealerBJ = total(house) === 21;
  if (!natural && !dealerBJ) await playHands();
  active = -1;
  hidden = false;
  message("");
  render();
  $("#house .card:last-child").classList.add("flip");
  sound.deal();
  await wait(560);
  if (!natural && hands.some((h) => total(h.cards) <= 21)) {
    say("House draws to 17.");
    while (total(house) < 17) await draw(house);
  }
  const dealer = total(house);
  let net = 0;
  for (const h of hands) {
    const points = total(h.cards);
    const factor =
      points > 21
        ? -1
        : points === dealer
          ? 0
          : natural
            ? 1.5
            : dealer > 21 || points > dealer
              ? 1
              : -1;
    bank += h.bet * (1 + factor);
    net += h.bet * factor;
    h.outcome =
      points > 21
        ? "Bust"
        : factor === 0
          ? "Push"
          : factor > 0
            ? "Win"
            : "Loss";
  }
  localStorage.setItem("rail.bank", bank);
  render();
  const title =
    natural && dealerBJ
      ? "Push"
      : natural && !dealerBJ
        ? "Blackjack"
        : dealerBJ && !natural
          ? "Dealer blackjack"
          : dealer > 21
            ? "Dealer busts"
            : hands.length > 1
              ? net === 0
                ? "Break even"
                : "Net"
              : hands[0].outcome;
  message(title + (net ? "  " + (net > 0 ? "+" : "") + net : ""), "stamp");
  sound.chime(net);
  if (net > 0 && !calm.matches) {
    for (let i = 0; i < 14; i++) {
      const spark = document.createElement("i");
      spark.className = "spark";
      main.append(spark);
      const angle = (i * Math.PI) / 7;
      const burst = spark.animate(
        [
          { transform: "translate(0,0)" },
          {
            transform:
              "translate(" +
              Math.round(30 * Math.cos(angle)) +
              "vmin," +
              Math.round(19 * Math.sin(angle)) +
              "vmin)",
            opacity: 0,
          },
        ],
        { duration: 650, easing: "steps(9,end)" },
      );
      burst.onfinish = () => spark.remove();
    }
  }
  if (net > 0) say(natural ? "A perfect ticket!" : "There goes my fare!", 1);
  else if (net < 0) say("Boo. I win!", 2);
  else say("Same train, same seat.");
}
async function run() {
  running = true;
  while (true) {
    await betting();
    while (true) {
      await round();
      if (bank < 1) {
        say("End of the line.");
        await choose([["Reboard · 500", "red"]]);
        bank = 500;
        stake = 10;
        break;
      }
      const next = await choose([
        ["Change bet"],
        ["Deal again", "red", bank < stake],
      ]);
      if (next === "Change bet") break;
    }
  }
}
function station(show) {
  main.hidden = show;
  $("#pause").hidden = show;
  $("#station").hidden = !show;
  board.textContent = running ? "Resume" : "Play";
}
board.onclick = () => {
  station(false);
  sound.whistle();
  if (!running) run();
};
function modal(rules) {
  $("#heading").textContent = rules ? "House rules" : "Paused";
  $("article").hidden = !rules;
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
  if (!main.hidden && !$("article").hidden) modal(false);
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
  if (ticket.open || e.altKey || e.ctrlKey || e.metaKey || e.repeat) return;
  if (e.key.startsWith("Arrow")) {
    const choices = Array.from(
      document.querySelectorAll(
        main.hidden ? "nav button:enabled" : "footer button:enabled",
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
  const action = Array.from(actions.children).find(
    (button) =>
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
Promise.allSettled(
  ["express", "felt"].map((name) => {
    const img = new Image();
    img.src = name + ".webp";
    return img.decode();
  }),
).then(() => {
  station(true);
  board.disabled = false;
});
