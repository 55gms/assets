// Draws a table from `state` messages: the dealer's row, the bench of seats
// with their hands and nameplates, the result stamp and the clocks. New
// cards come in one at a time, however many a message brings, so a round
// dealt all at once still looks dealt.
import { playingCard, avatar } from "./pixels.js";
import { score, total, value, suitOf, stopById } from "./table.js";
import { titleName } from "./account.js";
import * as sound from "./sound.js";

const $ = (s) => document.querySelector(s);
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
const fmt = (n) => Math.floor(n).toLocaleString("en-US");
const OUTCOMES = {
  blackjack: "Blackjack",
  charlie: "Charlie",
  win: "Win",
  push: "Push",
  loss: "Loss",
  bust: "Bust",
  surrender: "Surrendered",
};

// Deadlines may come as a time (ms since 1970) or as ms left.
export const until = (deadline, at = Date.now()) =>
  deadline ? (deadline > 1e12 ? deadline : at + deadline) : 0;

// Which seat a round's player sits in: ids are seat numbers, or a seat's id
// or name if the server ever sends those instead.
export function seatOf(state, id) {
  if (typeof id === "number") return id;
  return (state.seats || []).findIndex(
    (s) => s && (s.id === id || s.name === id),
  );
}
export function mine(state, round = state.round) {
  return round?.players.find((p) => seatOf(state, p.id) === state.you) || null;
}
export function myTurn(state) {
  const r = state.round;
  if (!r || r.phase !== "play" || !r.turn) return false;
  return seatOf(state, r.players[r.turn.p]?.id) === state.you;
}

// What happened to the player in a finished round, for the stamp and lines.
export function summary(state, round = state.round) {
  const me = mine(state, round);
  if (!me || !round) return null;
  const stop = stopById(state.stop);
  const dealer = round.dealer.filter((c) => c !== null);
  const dealerBJ = dealer.length === 2 && total(dealer) === 21;
  const net = me.hands.reduce((s, h) => s + (h.net || 0), 0);
  const hands = me.hands;
  const one = hands.length === 1 ? hands[0] : null;
  const suited =
    one?.outcome === "blackjack" &&
    stop.rules.suited &&
    suitOf(one.cards[0]) === suitOf(one.cards[1]);
  const trips =
    one?.outcome === "win" &&
    stop.rules.trips &&
    one.cards.length === 3 &&
    one.cards
      .map(value)
      .sort((a, b) => a - b)
      .join() === "6,7,8";
  return {
    net,
    hands,
    dealerBJ,
    dealerBust: total(dealer) > 21,
    blackjack: hands.some((h) => h.outcome === "blackjack"),
    allBust: hands.every((h) => h.outcome === "bust"),
    surrendered: hands.some((h) => h.outcome === "surrender"),
    charlie: hands.some((h) => h.outcome === "charlie"),
    suited,
    trips,
  };
}

export function createView({ main, back, gate, calm }) {
  const house = $("#house"),
    bench = $("#hands"),
    result = $("#result"),
    clock = $("#clock");
  // The table code, big enough to read out and click to copy, for friends to join.
  const codeBadge = document.createElement("button");
  codeBadge.id = "code";
  codeBadge.type = "button";
  codeBadge.hidden = true;
  codeBadge.addEventListener("click", () => {
    const code = codeBadge.dataset.code;
    if (!code) return;
    navigator.clipboard?.writeText(code).then(
      () => {
        codeBadge.classList.add("copied");
        setTimeout(() => codeBadge.classList.remove("copied"), 1500);
      },
      () => {},
    );
  });
  main.append(codeBadge);
  let state = null, // the last message drawn
    shown = null, // the round as drawn so far
    stale = true, // the next round on the table is a new one
    known = { dealer: [], hands: new Map() },
    queue = [],
    running = false,
    gen = 0, // bumps when the table is cleared, so old animations stop
    onShown = () => {},
    bubbles = new Map(); // seat -> { text, until, fresh }

  async function wait(ms, quick) {
    if (quick) return;
    await sleep(calm() ? 60 : ms);
    await gate();
  }

  function push(m) {
    queue.push(m);
    if (!running) run();
  }
  async function run() {
    const g = gen;
    running = true;
    while (queue.length && g === gen) {
      const m = queue.shift();
      await draw(m, queue.length > 1, g);
      if (g !== gen) return;
      onShown(m);
    }
    if (g === gen) running = false;
  }

  // Plays out the cards `m` adds to what is on the table.
  async function draw(m, quick, g) {
    const r = m.round;
    state = m;
    if (!r) {
      stale = true;
      if (m.phase === "deal") shown = null;
      paint(m, shown, null, true);
      return;
    }
    if (stale || r.dealer.length < known.dealer.length) {
      known = { dealer: [], hands: new Map() };
      stale = false;
    }
    const steps = [];
    const target = (p, h) => r.players[p].hands[h].cards;
    const key = (p, h) => p + ":" + h;
    if (!known.dealer.length && r.dealer.length) {
      // The first deal: one card each round the table, dealer last, twice.
      for (let i = 0; i < 2; i++) {
        r.players.forEach((p, pi) => {
          const cards = target(pi, 0);
          const have = known.hands.get(key(pi, 0)) || [];
          if (i < cards.length && have[i] !== cards[i])
            steps.push({ key: key(pi, 0), i, card: cards[i] });
        });
        if (i < r.dealer.length && known.dealer[i] !== r.dealer[i])
          steps.push({ key: "d", i, card: r.dealer[i] });
      }
    }
    const seen = new Set(steps.map((s) => s.key + "/" + s.i));
    r.players.forEach((p, pi) =>
      p.hands.forEach((hand, h) => {
        const have = known.hands.get(key(pi, h)) || [];
        hand.cards.forEach((c, i) => {
          if (seen.has(key(pi, h) + "/" + i)) return;
          if (have[i] !== c) steps.push({ key: key(pi, h), i, card: c });
        });
      }),
    );
    r.dealer.forEach((c, i) => {
      if (seen.has("d/" + i)) return;
      const had = known.dealer[i];
      if (had === c) return;
      steps.push({ key: "d", i, card: c, flip: had === null && c !== null });
    });
    // Hands draw from what is known, so the round fills in step by step.
    const drawn = {
      dealer: [...known.dealer],
      hands: new Map([...known.hands].map(([k, v]) => [k, [...v]])),
    };
    const partial = () => ({
      ...r,
      dealer: drawn.dealer,
      players: r.players.map((p, pi) => ({
        ...p,
        hands: p.hands.map((h, hi) => ({
          ...h,
          cards: drawn.hands.get(key(pi, hi)) || [],
          outcome: null,
          net: null,
        })),
      })),
    });
    for (const step of steps) {
      if (step.key === "d") drawn.dealer[step.i] = step.card;
      else {
        const list = drawn.hands.get(step.key) || [];
        list[step.i] = step.card;
        list.length = Math.max(list.length, step.i + 1);
        drawn.hands.set(step.key, list);
      }
      paint(m, partial(), step, false);
      sound.deal();
      await wait(
        step.flip ? 560 : step.key === "d" && r.phase !== "play" ? 450 : 350,
        quick,
      );
      if (g !== gen) return;
    }
    known = {
      dealer: [...r.dealer],
      hands: new Map(
        r.players.flatMap((p, pi) =>
          p.hands.map((h, hi) => [key(pi, hi), [...h.cards]]),
        ),
      ),
    };
    shown = r;
    paint(m, r, null, true);
  }

  function row(cards, label, { selected, spread, fresh, small }) {
    const el = document.createElement("section");
    el.className = "row" + (selected ? " selected" : "");
    const text = document.createElement("span");
    text.textContent = label;
    el.append(text);
    cards.forEach((c, i) => {
      const face = playingCard(c ?? null, back());
      const step = Math.min(
        small ? 52 : 78,
        spread / Math.max(1, cards.length - 1),
      );
      face.style.left =
        "calc(50% + " + (i - (cards.length - 1) / 2) * step + "%)";
      if (fresh && fresh.i === i)
        face.classList.add(fresh.flip ? "flip" : "slide");
      el.append(face);
    });
    return el;
  }
  const label = (cards) => {
    const visible = cards.filter((c) => c !== null);
    if (!visible.length) return "";
    const { total: t, low, soft } = score(visible);
    return (soft && t < 21 ? low + " / " : "") + t;
  };

  // The order seats sit on the bench: yours in the middle.
  function order(m) {
    const n = m.seats?.length || 1;
    if (m.mode === "solo" || n === 1) return [m.you ?? 0];
    return Array.from(
      { length: n },
      (_, k) => (m.you + k - Math.floor(n / 2) + n * 2) % n,
    );
  }

  function paint(m, r, fresh, final) {
    const seats = m.seats || [];
    const me = seats[m.you] || {};
    const shared = m.mode !== "solo";
    main.classList.toggle("shared", shared);
    main.classList.toggle("race", m.mode === "race");
    const myPlayer = r ? mine(m, r) : null;
    $("#bank").textContent = fmt(me.stack ?? 0);
    $("#bet").textContent = fmt(
      myPlayer && r === m.round
        ? myPlayer.hands.reduce((s, h) => s + h.bet, 0)
        : me.bet || 0,
    );
    const stop = stopById(m.stop);
    $("#where").textContent =
      m.mode === "race"
        ? "Race · hand " +
          Math.max(1, m.race?.hand || 1) +
          " of " +
          (m.race?.of || 10)
        : stop.name;
    const code = m.mode !== "race" && m.code ? String(m.code) : "";
    codeBadge.hidden = !code;
    if (code !== codeBadge.dataset.code) {
      codeBadge.dataset.code = code;
      codeBadge.replaceChildren(
        Object.assign(document.createElement("small"), {
          textContent: "Table code",
        }),
        Object.assign(document.createElement("b"), { textContent: code }),
      );
      codeBadge.title = "Copy the code for friends to join";
    }

    const dealer = r?.dealer || [];
    house.replaceChildren(
      dealer.length
        ? row(dealer, "Dealer  " + label(dealer), {
            spread: 235,
            fresh: fresh?.key === "d" ? fresh : null,
          })
        : playingCard(null, back()),
    );

    const turnSeat =
      r && r.phase === "play" && r.turn
        ? seatOf(m, r.players[r.turn.p]?.id)
        : -1;
    const standings = m.mode === "race" ? raceRanks(m) : null;
    if (!shared && !r && m.phase === "betting") {
      bench.textContent = "Place your bet";
    } else {
      bench.replaceChildren(
        ...order(m).map((si) => {
          const seat = seats[si];
          const el = document.createElement("div");
          el.className = "seat";
          el.dataset.seat = si;
          if (si === m.you) el.classList.add("me");
          if (!seat) {
            el.classList.add("empty");
            if (shared) el.append(plate(null));
            return el;
          }
          if (seat.out) el.classList.add("out");
          if (si === turnSeat) el.classList.add("turn");
          const pi = r
            ? r.players.findIndex((p) => seatOf(m, p.id) === si)
            : -1;
          const player = pi >= 0 ? r.players[pi] : null;
          const hands = document.createElement("div");
          hands.className = "hands";
          const small = si !== m.you;
          player?.hands.forEach((h, hi) => {
            const many = player.hands.length > 1;
            let text =
              (many ? "Hand " + (hi + 1) : small ? "" : "You") +
              "  " +
              label(h.cards);
            if (final && h.outcome) {
              text = OUTCOMES[h.outcome] || h.outcome;
              if (h.net) text += " " + (h.net > 0 ? "+" : "") + fmt(h.net);
            }
            hands.append(
              row(h.cards, text.trim(), {
                selected: si === turnSeat && r.turn.p === pi && r.turn.h === hi,
                spread: small ? (many ? 70 : 130) : many ? 115 : 235,
                fresh: fresh?.key === pi + ":" + hi ? fresh : null,
                small,
              }),
            );
          });
          el.append(hands);
          if (shared) el.append(plate(seat, si, m, standings));
          return el;
        }),
      );
    }
    for (const [si, b] of bubbles) showBubble(si, b);

    // A finished round keeps its stamp until the next deal or Change bet.
    if (final && r?.phase === "done") stamp(m, r);
    else if (!r && m.phase === "betting") {
      result.className = "";
      result.textContent = "Blackjack pays 3:2";
    } else if (r?.phase !== "done") {
      result.className = "";
      result.textContent = "";
    }
    tickClock();
  }

  function raceRanks(m) {
    const stacks = (m.seats || []).map((s, i) =>
      s
        ? Array.isArray(m.race?.stacks)
          ? (m.race.stacks[i] ?? s.stack)
          : s.stack
        : -1,
    );
    return stacks.map((v) =>
      v < 0 ? 0 : 1 + stacks.filter((o) => o > v).length,
    );
  }

  function plate(seat, si, m, standings) {
    const el = document.createElement("div");
    el.className = "plate";
    if (!seat) {
      el.textContent = "Empty seat";
      return el;
    }
    el.append(avatar(seat.avatar));
    const who = document.createElement("div");
    const name = document.createElement("b");
    name.textContent = si === m.you ? seat.name + " (you)" : seat.name;
    const title = document.createElement("small");
    title.textContent = titleName(seat.title) || (seat.account ? "" : "Guest");
    const money = document.createElement("span");
    money.textContent =
      (standings ? "#" + standings[si] + " · " : "") +
      fmt(seat.stack ?? 0) +
      (seat.bet ? " · bet " + fmt(seat.bet) : seat.out ? " · sitting out" : "");
    who.append(name, title, money);
    el.append(who);
    const bar = document.createElement("i");
    bar.className = "bar";
    el.append(bar);
    return el;
  }

  function stamp(m, r) {
    const s = summary(m, r);
    if (!s) {
      result.textContent = "";
      result.className = "";
      return;
    }
    const one = s.hands.length === 1 ? s.hands[0] : null;
    let title;
    if (s.dealerBJ && !s.blackjack) title = "Dealer blackjack";
    else if (s.suited) title = "Suited blackjack";
    else if (s.blackjack && one) title = "Blackjack";
    else if (s.charlie && one) title = "Five-card Charlie";
    else if (s.trips) title = "Six seven eight";
    else if (one?.outcome === "surrender") title = "Surrendered";
    else if (s.dealerBust && s.net > 0 && one) title = "Dealer busts";
    else if (one) title = OUTCOMES[one.outcome] || "Done";
    else title = s.net === 0 ? "Break even" : "Net";
    const text =
      title + (s.net ? "  " + (s.net > 0 ? "+" : "") + fmt(s.net) : "");
    if (result.textContent === text && result.classList.contains("stamp"))
      return;
    result.textContent = text;
    result.className = "stamp";
    sound.chime(s.net);
    if (s.net > 0 && !calm()) sparks();
  }

  function sparks() {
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

  // Speech bubbles stay over a seat for a few seconds, through redraws.
  function bubble(si, text) {
    bubbles.set(si, { text, until: Date.now() + 2600, fresh: true });
    showBubble(si, bubbles.get(si));
    setTimeout(() => {
      if (
        bubbles.get(si)?.text === text &&
        bubbles.get(si).until <= Date.now() + 50
      ) {
        bubbles.delete(si);
        bench.querySelector('[data-seat="' + si + '"] .bubble')?.remove();
      }
    }, 2650);
  }
  function showBubble(si, b) {
    const seat = bench.querySelector('[data-seat="' + si + '"]');
    if (!seat || b.until < Date.now()) return;
    seat.querySelector(".bubble")?.remove();
    const el = document.createElement("q");
    el.className = "bubble" + (b.fresh ? " pop" : "");
    el.textContent = b.text;
    b.fresh = false;
    seat.append(el);
  }

  // Betting windows count down in words; turns run down a bar.
  let lastTick = 0;
  function tickClock() {
    const m = state;
    if (!m) return;
    const end = until(m.deadline, m.at);
    const left = end ? Math.max(0, end - Date.now()) : 0;
    if (m.phase === "waiting") {
      const n = (m.seats || []).filter(Boolean).length;
      clock.textContent =
        m.mode === "race"
          ? "Waiting for racers · " +
            n +
            " of 4" +
            (left ? " · starts in " + Math.ceil(left / 1000) : "")
          : "Waiting for players";
    } else if (m.phase === "betting" && left)
      clock.textContent = "Bets close in " + Math.ceil(left / 1000);
    else if (
      m.phase === "betting" &&
      m.mode !== "solo" &&
      !shown &&
      !m.seats?.[m.you]?.bet
    )
      clock.textContent = "Place your bet";
    else clock.textContent = "";
    const turn = bench.querySelector(".turn .bar");
    bench
      .querySelectorAll(".bar")
      .forEach((b) => b !== turn && (b.style.width = "0"));
    if (turn && m.phase === "play" && left) {
      turn.style.width = Math.min(100, (left / 20000) * 100) + "%";
      if (bench.querySelector(".turn.me") && left < 5000) {
        const s = Math.ceil(left / 1000);
        if (s !== lastTick) {
          lastTick = s;
          sound.tick();
        }
      }
    }
  }
  const timer = setInterval(tickClock, 250);

  return {
    push,
    bubble,
    set onShown(fn) {
      onShown = fn;
    },
    get state() {
      return state;
    },
    clearRound() {
      shown = null;
      stale = true;
      known = { dealer: [], hands: new Map() };
      if (state) paint(state, null, null, true);
    },
    clear() {
      gen++;
      running = false;
      queue = [];
      state = null;
      shown = null;
      stale = true;
      known = { dealer: [], hands: new Map() };
      bubbles.clear();
      house.replaceChildren();
      bench.replaceChildren();
      result.textContent = "";
      result.className = "";
      clock.textContent = "";
    },
    destroy() {
      clearInterval(timer);
    },
  };
}
