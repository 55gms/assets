import { cardElement } from "./cards.js";
import { playOffline, playOnline } from "./game.js";
import { isMuted, sounds, toggleMuted, unlock } from "./sound.js";

const $ = (id) => document.getElementById(id);
const menu = $("menu");
const amount = $("amount");
const calm = matchMedia("(prefers-reduced-motion: reduce)");
const chips = (n) => n.toLocaleString("en-US");

let game = null;
let state = null;
let options = null;

// ---- The table ----

function make(tag, className, parent) {
  const el = document.createElement(tag);
  el.className = className;
  parent.append(el);
  return el;
}

// Places 0 to 5 run clockwise from the bottom, where you always sit.
const places = Array.from({ length: 6 }, (_, i) => {
  const root = make("div", `seat at${i}`, $("table"));
  const cards = make("div", "cards", root);
  const plate = make("div", "plate", root);
  make("span", "portrait", plate);
  const name = make("b", "name", plate);
  const stack = make("span", "stack", plate);
  const timer = make("i", "timer", plate);
  const dealer = make("span", "dealer", root);
  dealer.textContent = "D";
  dealer.title = "Dealer";
  const last = make("span", "last", root);
  const bet = make("div", `bet at${i}`, $("table"));
  make("i", "chip", bet);
  const betAmount = make("span", "", bet);
  return { root, cards, name, stack, timer, dealer, last, bet, betAmount };
});

function slide(el, from, { delay = 0, spin = false } = {}) {
  if (calm.matches) return;
  const a = from.getBoundingClientRect();
  const b = el.getBoundingClientRect();
  const x = a.left + a.width / 2 - b.left - b.width / 2;
  const y = a.top + a.height / 2 - b.top - b.height / 2;
  el.animate(
    [
      {
        transform: `translate(${x}px, ${y}px) rotate(${spin ? -120 : 0}deg) scale(0.7)`,
        opacity: 0,
      },
      { opacity: 1, offset: 0.25 },
      { transform: "none" },
    ],
    {
      duration: 380,
      delay,
      easing: "cubic-bezier(.2,.8,.3,1)",
      fill: "backwards",
    },
  );
}

function flip(el, delay = 0) {
  if (calm.matches) return;
  el.animate([{ transform: "rotateY(90deg)" }, { transform: "none" }], {
    duration: 260,
    delay,
    easing: "ease-out",
    fill: "backwards",
  });
}

// Sends a chip across the table, from one element to another.
function fly(from, to) {
  if (calm.matches) return;
  const a = from.getBoundingClientRect();
  const b = to.getBoundingClientRect();
  const el = make("i", "chip flying", document.body);
  el.style.left = `${a.left + a.width / 2}px`;
  el.style.top = `${a.top + a.height / 2}px`;
  const x = b.left + b.width / 2 - a.left - a.width / 2;
  const y = b.top + b.height / 2 - a.top - a.height / 2;
  el.animate(
    [
      { transform: "translate(-50%, -50%)" },
      { transform: `translate(calc(${x}px - 50%), calc(${y}px - 50%))` },
    ],
    { duration: 420, easing: "ease-in-out" },
  ).finished.finally(() => el.remove());
}

const placeOf = (m, seat) => places[(seat - Math.max(0, m.seat) + 6) % 6];

function showCards(slot, cards, order, fresh) {
  cards.forEach((card, i) => {
    const key = card === null ? "back" : String(card);
    const old = slot.children[i];
    if (old && !fresh && old.dataset.key === key) return;
    const el = cardElement(card);
    el.dataset.key = key;
    if (old) old.replaceWith(el);
    else slot.append(el);
    if (fresh || !old)
      slide(el, $("pot"), { delay: (order + i * 6) * 45, spin: true });
    else flip(el, i * 80);
  });
  while (slot.children.length > cards.length) slot.lastChild.remove();
}

function showSeat(m, seat, fresh) {
  const place = placeOf(m, seat);
  const p = m.seats[seat];
  place.root.classList.toggle("empty", !p);
  place.bet.hidden = !p?.bet;
  if (!p) {
    place.cards.replaceChildren();
    place.name.textContent = "Empty seat";
    place.stack.textContent = "";
    place.last.textContent = "";
    place.dealer.hidden = true;
    place.root.classList.remove("acting", "folded", "won", "you");
    return;
  }
  const me = seat === m.seat;
  place.name.textContent = me ? "You" : p.name;
  place.name.dataset.bot = p.bot ? "bot" : "";
  place.name.title = p.name;
  place.stack.textContent = p.gone ? "Left" : chips(p.stack);
  place.last.textContent = p.won ? `+${chips(p.won)}` : p.last;
  place.last.title = p.last;
  place.dealer.hidden = seat !== m.button || m.phase === "wait";
  place.betAmount.textContent = chips(p.bet);
  place.root.classList.toggle("you", me);
  place.root.classList.toggle("acting", seat === m.toAct);
  place.root.classList.toggle("folded", p.folded || !p.inHand);
  place.root.classList.toggle("won", p.won > 0);
  showCards(place.cards, p.cards, (seat - m.button + 5) % 6, fresh);
}

function showBoard(m, fresh) {
  const board = $("board");
  const had = fresh ? 0 : board.querySelectorAll(".card").length;
  if (had > m.board.length || fresh) board.replaceChildren();
  const before = board.children.length;
  m.board.slice(before).forEach((card, i) => {
    const el = cardElement(card);
    board.append(el);
    flip(el, i * 130);
  });
  return m.board.length - before;
}

function headline(m) {
  const me = m.seats[m.seat];
  if (m.seat < 0) return "You’ll get a seat after this hand.";
  if (m.phase === "wait") {
    if (!me.stack) return "You’re out of chips.";
    return m.code
      ? `Share code ${m.code} and the game starts when a friend joins.`
      : "Waiting for another player…";
  }
  if (m.phase === "show") {
    const winners = m.seats.filter((p) => p?.won);
    if (winners.length > 1)
      return `${winners.length} winners · Pot ${chips(m.pot)}`;
    const [winner] = winners;
    if (!winner) return "Hand complete";
    const who = winner === me ? "You win" : `${winner.name} wins`;
    const hand = m.result.hand;
    return `${who} ${chips(winner.won)}` + (hand ? ` · ${hand}` : "");
  }
  if (!me.inHand)
    return me.stack ? "You’re in from the next hand." : "You’re out of chips.";
  if (m.options)
    return m.options.call
      ? `Your turn · ${chips(m.options.call)} to call`
      : "Your turn";
  if (m.phase === "run") return "All in. Dealing the rest…";
  const acting = m.seats[m.toAct];
  return acting ? `${acting.name} is thinking…` : "";
}

let countdown;
function showClock(m, before) {
  if (before?.turn === m.turn && before.toAct === m.toAct) return;
  countdown?.cancel();
  countdown = null;
  if (!m.left || m.toAct < 0) return;
  countdown = placeOf(m, m.toAct).timer.animate(
    [
      { transform: `scaleX(${m.left / m.clock})`, opacity: 1 },
      { transform: "scaleX(0)", opacity: 1 },
    ],
    { duration: m.left },
  );
}

const streets = { 0: "Pre-flop", 3: "Flop", 4: "Turn", 5: "River" };

function receive(m) {
  const before = state;
  // The first state of a game, or a changed seat, is drawn without history.
  const same = before && before.seat === m.seat && before.hand === m.hand;
  const fresh = !same;
  state = m;
  if (!before) {
    document.body.classList.remove("lobby");
    menu.close();
  }

  const bets = [];
  if (same)
    before.seats.forEach((p, seat) => {
      const now = m.seats[seat];
      if (p?.bet && !now?.bet) fly(placeOf(m, seat).bet, $("pot"));
      if (now && now.bet > (p?.bet || 0)) bets.push(placeOf(m, seat));
    });

  for (let seat = 0; seat < 6; seat++) showSeat(m, seat, fresh);
  for (const place of bets) fly(place.root, place.bet);
  const dealt = showBoard(m, fresh);
  $("pot").textContent = m.pot ? `Pot ${chips(m.pot)}` : "";
  const street = m.phase === "show" ? "Result" : streets[m.board.length];
  $("street").textContent =
    m.phase === "wait" ? "Waiting" : `Hand ${m.hand} · ${street}`;
  $("message").textContent = headline(m);
  $("message").classList.toggle(
    "highlight",
    Boolean(m.options) || m.phase === "show",
  );
  $("hint").textContent = m.phase === "show" ? "" : m.hint;

  const winning = new Set(m.result?.best);
  $("table").classList.toggle("showdown", winning.size > 0);
  for (const el of $("table").querySelectorAll(".card"))
    el.classList.toggle("best", winning.has(Number(el.dataset.card ?? -1)));

  const me = m.seats[m.seat];
  $("rebuy").hidden = !(
    me &&
    !me.stack &&
    (m.phase === "show" || m.phase === "wait" || !me.inHand)
  );
  $("code").hidden = !m.code;
  $("code").textContent = `Code ${m.code}`;
  $("bots").hidden = !m.code || !m.host;
  $("bots").setAttribute("aria-pressed", String(m.bots));
  $("bots").textContent = m.bots ? "Bots on" : "Bots off";

  showClock(m, before);
  const newTurn = m.options && (before?.turn !== m.turn || !before.options);
  if (newTurn || !m.options) setOptions(m.options);
  else options = m.options;

  if (fresh && m.phase === "bet") sounds.cards(4);
  else if (dealt > 0) sounds.cards(dealt);
  else if (bets.length) sounds.chips();
  else if (same && before.phase === "bet" && before.toAct >= 0) {
    if (m.seats[before.toAct]?.last === "Check") sounds.knock();
  }
  if (newTurn) sounds.turn();
  if (m.phase === "show" && before?.phase !== "show") {
    m.seats.forEach((p, seat) => {
      if (p?.won) fly($("pot"), placeOf(m, seat).root);
    });
    if (me?.won) sounds.win();
  }
}

// ---- Your move ----

const canRaise = () => Boolean(options?.canRaise);

function setAmount(value) {
  const { min, max } = options;
  let to = Math.round(value / 5) * 5;
  if (value >= max || to > max) to = max;
  else if (to < min) to = min;
  amount.value = to;
  const fraction = min === max ? 1 : (to - min) / (max - min);
  amount.style.setProperty("--filled", `${100 * fraction}%`);
  const word = to === max ? "All in" : options.current ? "Raise to" : "Bet";
  $("raise").textContent = `${word} ${chips(to)}`;
  amount.setAttribute("aria-valuetext", chips(to));
}

const potShare = (share) =>
  options.current + share * (state.pot + options.call);

function setOptions(next) {
  options = next;
  $("actions").classList.toggle("ready", Boolean(next));
  $("fold").disabled = !next?.call;
  $("call").disabled = !next;
  $("call").textContent = !next?.call
    ? "Check"
    : next.call === state.seats[state.seat].stack
      ? `All in ${chips(next.call)}`
      : `Call ${chips(next.call)}`;
  const open = canRaise();
  $("raise").disabled = !open;
  amount.disabled = !open || next.min === next.max;
  for (const button of document.querySelectorAll("[data-share]"))
    button.disabled = !open;
  if (open) {
    amount.min = next.min;
    amount.max = next.max;
    setAmount(next.min);
  } else {
    amount.value = amount.min || 0;
    amount.removeAttribute("aria-valuetext");
    amount.style.setProperty("--filled", "0%");
    $("raise").textContent = "Raise";
  }
}

function act(move) {
  if (!options || !game) return;
  unlock();
  // Grey out first: an offline move updates the table before it returns.
  setOptions(null);
  game.act(move);
}

const fold = () => options?.call && act({ a: "fold" });
const call = () => act({ a: "call" });
const raise = () => canRaise() && act({ a: "raise", to: Number(amount.value) });

$("fold").onclick = fold;
$("call").onclick = call;
$("raise").onclick = raise;
amount.oninput = () => canRaise() && setAmount(Number(amount.value));
for (const button of document.querySelectorAll("[data-share]"))
  button.onclick = () => {
    if (!canRaise()) return;
    const { share } = button.dataset;
    setAmount(share === "all" ? options.max : potShare(Number(share)));
  };

window.addEventListener("keydown", (e) => {
  if (menu.open || !options || e.ctrlKey || e.metaKey || e.altKey) return;
  const key = e.key.toLowerCase();
  if (e.repeat && !key.startsWith("arrow")) return;
  if (key === "f") fold();
  else if (key === "c") call();
  else if (key === "r") raise();
  else if (key === "arrowup" || key === "arrowdown") {
    if (canRaise())
      setAmount(Number(amount.value) + (key === "arrowup" ? 10 : -10));
  } else if (
    e.target === amount &&
    (key === "arrowleft" || key === "arrowright")
  ) {
    if (canRaise())
      setAmount(Number(amount.value) + (key === "arrowright" ? 5 : -5));
  } else return;
  e.preventDefault();
});

// ---- Menu ----

function clearTable() {
  state = null;
  countdown?.cancel();
  countdown = null;
  setOptions(null);
  for (const place of places) {
    place.root.classList.remove("acting", "folded", "won", "you");
    place.root.classList.add("empty");
    place.cards.replaceChildren();
    place.name.textContent = "Empty seat";
    place.stack.textContent = place.last.textContent = "";
    place.dealer.hidden = place.bet.hidden = true;
  }
  $("board").replaceChildren();
  for (const id of ["pot", "message", "hint"]) $(id).textContent = "";
  for (const id of ["rebuy", "code", "bots"]) $(id).hidden = true;
}

// The examples use the same rank and suit encoding as the live deck.
const examples = [
  ["Straight flush", [42, 38, 34, 30, 26]],
  ["Four of a kind", [44, 45, 46, 47, 8]],
  ["Full house", [32, 33, 34, 11, 10]],
  ["Flush", [51, 43, 27, 15, 7]],
  ["Straight", [28, 26, 21, 19, 14]],
  ["Three of a kind", [39, 38, 36, 23, 5]],
  ["Two pair", [49, 51, 32, 34, 11]],
  ["Pair", [20, 21, 47, 38, 0]],
  ["High card", [51, 41, 30, 8, 2]],
];
for (const [name, cards] of examples) {
  const row = make("li", "", $("hands"));
  row.append(name, ...cards.map(cardElement));
}

function showPage(page) {
  const subpage = page === "private" || page === "guide";
  for (const id of ["home", "playing", "private", "guide"])
    $(id).hidden = id !== (page === "busy" ? "playing" : page);
  $("back").hidden = !subpage;
  $("help").hidden = subpage || page === "busy";
  $("menuTitle").hidden = subpage;
  $("notice").hidden = subpage || !$("notice").textContent;
  if (!menu.open) menu.showModal();
  const focus = {
    home: "quick",
    private: "myName",
    guide: "back",
    playing: "resume",
    busy: "leave",
  };
  $(focus[page]).focus({ preventScroll: true });
  menu.scrollTop = 0;
}

function openMenu(notice = "", busy = false) {
  document.body.classList.toggle("lobby", !state);
  $("notice").textContent = notice;
  $("resume").hidden = !state;
  $("leave").textContent = busy ? "Cancel" : "Leave table";
  showPage(busy ? "busy" : state ? "playing" : "home");
}

function stop(notice) {
  game?.stop();
  game = null;
  clearTable();
  openMenu(notice);
}

function offline() {
  unlock();
  clearTable();
  // The table reports its first state before playOffline returns.
  game = playOffline(receive);
}

function online(request) {
  unlock();
  clearTable();
  openMenu("Finding your seat…", true);
  game = playOnline(request, receive, stop);
}

const myName = () => $("myName").value.trim();
function keepName() {
  try {
    localStorage.setItem("poker-name", myName());
  } catch {}
}
try {
  $("myName").value = localStorage.getItem("poker-name") || "";
} catch {}

$("friends").onclick = () => showPage("private");
$("help").onclick = () => showPage("guide");
$("back").onclick = () => {
  const trigger = $("guide").hidden ? "friends" : "help";
  showPage(state ? "playing" : "home");
  $(trigger).focus();
};
$("quick").onclick = () => online({ t: "quick" });
$("solo").onclick = offline;
$("create").onclick = () => {
  keepName();
  online({ t: "host", name: myName(), bots: $("withBots").checked });
};
$("join").onsubmit = (e) => {
  e.preventDefault();
  keepName();
  online({
    t: "join",
    name: myName(),
    code: $("joinCode").value.trim().toUpperCase(),
  });
};
$("open").onclick = () => openMenu();
$("resume").onclick = () => menu.close();
$("leave").onclick = () => stop();
// Escape goes back to a game, never to an empty table.
menu.oncancel = (e) => {
  if (!$("back").hidden) {
    e.preventDefault();
    $("back").click();
  } else if (!state) {
    e.preventDefault();
    if (game) stop();
  }
};
// Some browsers close a dialog on a second Escape whatever oncancel says.
menu.onclose = () => {
  if (!state && !game) setTimeout(() => !game && openMenu());
};

$("rebuy").onclick = () => game?.rebuy();
$("bots").onclick = () => game?.setBots(!state.bots);
$("code").onclick = async () => {
  const { code } = state;
  try {
    await navigator.clipboard.writeText(code);
    $("code").textContent = "Copied";
    setTimeout(() => {
      if (state?.code === code) $("code").textContent = `Code ${code}`;
    }, 1200);
  } catch {
    getSelection().selectAllChildren($("code"));
  }
};
const soundButtons = document.querySelectorAll(".sound");
function showMuted() {
  for (const button of soundButtons)
    button.setAttribute("aria-pressed", String(!isMuted()));
}
for (const button of soundButtons) {
  button.onclick = () => {
    unlock();
    toggleMuted();
    showMuted();
  };
}
window.addEventListener("pagehide", () => game?.stop());

showMuted();
clearTable();
openMenu();
