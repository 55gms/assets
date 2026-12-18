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
    { duration: 380, delay, easing: "cubic-bezier(.2,.8,.3,1)", fill: "backwards" },
  );
}

function flip(el, delay = 0) {
  if (calm.matches) return;
  el.animate(
    [{ transform: "rotateY(90deg)" }, { transform: "none" }],
    { duration: 260, delay, easing: "ease-out", fill: "backwards" },
  );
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
    if (fresh || !old) slide(el, $("pot"), { delay: (order + i * 6) * 45, spin: true });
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
  showCards(place.cards, p.cards, (seat - m.button + 5) % 6, fresh);
  place.name.textContent = me ? "You" : p.name;
  place.name.dataset.bot = p.bot ? "bot" : "";
  place.stack.textContent = p.gone ? "Left" : chips(p.stack);
  place.last.textContent = p.won ? `+${chips(p.won)}` : p.last;
  place.last.title = p.last;
  place.dealer.hidden = seat !== m.button || m.phase === "wait";
  place.betAmount.textContent = chips(p.bet);
  place.root.classList.toggle("you", me);
  place.root.classList.toggle("acting", seat === m.toAct);
  place.root.classList.toggle("folded", p.folded || !p.inHand);
  place.root.classList.toggle("won", p.won > 0);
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
    const winners = m.seats.flatMap((p, seat) => (p?.won ? [{ p, seat }] : []));
    const text = winners.map(({ p, seat }) =>
      seat === m.seat
        ? `You win ${chips(p.won)}`
        : `${p.name} wins ${chips(p.won)}`,
    );
    const hand = winners.length === 1 && m.result.hand;
    return text.join(" · ") + (hand ? ` with ${hand[0].toLowerCase()}${hand.slice(1)}` : "");
  }
  if (!me.inHand)
    return me.stack ? "You’re in from the next hand." : "You’re out of chips.";
  if (m.options)
    return m.options.call
      ? `Your turn: ${chips(m.options.call)} to call`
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

function receive(m) {
  const before = state;
  // The first state of a game, or a changed seat, is drawn without history.
  const same = before && before.seat === m.seat && before.hand === m.hand;
  const fresh = !same;
  state = m;
  if (menu.open && !before) menu.close();

  let bet = false;
  if (same)
    before.seats.forEach((p, seat) => {
      const now = m.seats[seat];
      if (p?.bet && !now?.bet) fly(placeOf(m, seat).bet, $("pot"));
      if (now && now.bet > (p?.bet || 0)) bet = true;
    });

  for (let seat = 0; seat < 6; seat++) showSeat(m, seat, fresh);
  const dealt = showBoard(m, fresh);
  $("pot").textContent = m.pot ? `Pot ${chips(m.pot)}` : "";
  $("message").textContent = headline(m);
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
  else if (bet) sounds.chips();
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
  } else $("raise").textContent = "Raise";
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
  if (menu.open || !options || e.repeat || e.ctrlKey || e.metaKey || e.altKey)
    return;
  const key = e.key.toLowerCase();
  if (key === "f") fold();
  else if (key === "c") call();
  else if (key === "r") raise();
  else if ((key === "arrowup" || key === "arrowdown") && e.target !== amount) {
    if (canRaise())
      setAmount(Number(amount.value) + (key === "arrowup" ? 10 : -10));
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

function openMenu(notice = "", busy = false) {
  $("notice").textContent = notice;
  $("notice").hidden = !notice;
  $("choices").hidden = busy || Boolean(state);
  $("playing").hidden = !busy && !state;
  $("resume").hidden = !state;
  $("leave").textContent = busy ? "Cancel" : "Leave table";
  if (!menu.open) menu.showModal();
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
  menu.close();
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
  if (!state) e.preventDefault();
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
function showMuted() {
  $("sound").setAttribute("aria-pressed", String(!isMuted()));
}
$("sound").onclick = () => {
  unlock();
  toggleMuted();
  showMuted();
};
window.addEventListener("pagehide", () => game?.stop());

showMuted();
clearTable();
openMenu();
