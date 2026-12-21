// One sitting at a table: where the cards come from (this browser for a
// guest's solo game, the multiplayer server for everything else), the
// buttons along the bottom, and what the host says about it all.
import { host as hostSprite, chipStyle } from "./pixels.js";
import { stopById, total } from "./table.js";
import { say as pick, MOOD, EMOTES, LINES } from "./lines.js";
import * as sound from "./sound.js";
import * as account from "./account.js";
import { connect } from "./net.js";
import { playLocal } from "./game.js";
import { createView, summary, mine, myTurn } from "./view.js";
import { createBetSpot, breakdown } from "./chips.js";

const $ = (s) => document.querySelector(s);
const fmt = (n) => Math.floor(n).toLocaleString("en-US");

// Chips on the rail at each stop, smallest first.
const DENOMS = {
  platform: [1, 5, 25, 100],
  dining: [5, 10, 50, 100],
  mail: [5, 25, 100, 250],
  sleeper: [10, 50, 100, 500],
  ghost: [25, 100, 500, 1000],
  terminus: [100, 500, 1000, 5000],
  race: [10, 25, 100, 250],
};
const RACE = { min: 10, max: 500 };
const KEYS = { hit: "H", stand: "S", double: "D", split: "P", surrender: "R" };

export function createTable({ main, gate, calm, onEnd, onNewStop, onStamp }) {
  const actions = $("#actions"),
    quip = $("#quip"),
    porter = $("#porter"),
    emotes = $("#emotes");
  const view = createView({
    main,
    gate,
    calm,
    back: () => account.equipped("back"),
  });
  const spot = createBetSpot({
    main,
    calm,
    chipSet: () => account.equipped("chips"),
  });
  // Clicking the stack while betting takes its smallest chip back.
  let takeChip = null;
  spot.onTake = () => takeChip?.();
  let conn = null,
    opts = null,
    hostId = "ollie",
    sprite = null,
    mood = 0,
    last = null,
    stakes = {},
    pending = null,
    hasPlayed = false,
    picking = true,
    spokeAt = 0,
    lastInput = Date.now(),
    idleSaid = false,
    wins = 0,
    losses = 0,
    brokeSaid = false,
    bustSaid = new Set(),
    lastEmote = 0,
    ownEmoteAt = 0;

  function setHost(id) {
    if (sprite && id === hostId) return;
    hostId = id;
    sprite = hostSprite(id);
    porter.replaceChildren(sprite.canvas);
    porter.dataset.host = id;
  }

  // Strong lines are about something the player just did or won; weak ones
  // (whose turn it is, who sat down) wait for a strong one to be read.
  function speak(moment, strong = true) {
    if (!strong && Date.now() - spokeAt < 2500) return;
    const text = pick(hostId, moment);
    if (!text) return;
    quip.textContent = text;
    mood = MOOD[moment] || 0;
    sprite?.frame(0, mood, calm());
    if (strong) spokeAt = Date.now();
  }

  function limits(m) {
    return m?.mode === "race" ? RACE : stopById(m?.stop || opts?.stop);
  }

  function buttons(list) {
    takeChip = null;
    actions.replaceChildren(
      ...list.map((b) => {
        if (typeof b === "string") {
          const p = document.createElement("p");
          p.className = "wait";
          p.textContent = b;
          return p;
        }
        const el = document.createElement("button");
        el.textContent = b.label;
        el.className = b.cls || "";
        el.disabled = !!b.disabled;
        if (b.key) {
          el.setAttribute("aria-keyshortcuts", b.key);
          el.title = b.label + " (" + b.key + ")";
        }
        if (b.style)
          for (const [k, v] of Object.entries(b.style))
            el.style.setProperty(k, v);
        el.onclick = () => {
          lastInput = Date.now();
          idleSaid = false;
          b.onClick(el);
        };
        return el;
      }),
    );
  }

  function place(m, amount) {
    const { min, max } = limits(m);
    if (amount > max * 0.45 && amount > min * 2) speak("betBig");
    else if (amount <= min * 2) speak("betSmall");
    sound.chip();
    pending = { amount, at: Date.now() };
    setTimeout(() => {
      if (pending && Date.now() - pending.at >= 2900) {
        pending = null;
        if (last) controls(last);
      }
    }, 3000);
    conn.send({ t: "bet", amount });
    controls(m);
  }

  function bettingButtons(m) {
    const me = m.seats[m.you];
    const { min, max } = limits(m);
    const stack = me.stack ?? 0;
    const cap = Math.min(max, stack);
    const key = m.mode === "race" ? "race" : m.stop;
    let stake = stakes[key] ?? Math.min(min * 2, max);
    stake = Math.min(stake, cap);
    const denoms = DENOMS[key] || DENOMS.platform;
    const set = account.equipped("chips");
    const redraw = () => bettingButtons(m);
    stakes[key] = stake;
    const goLabel =
      stake > 0 && stake < min
        ? "Min " + fmt(min)
        : m.mode === "solo"
          ? "Deal"
          : "Bet";
    buttons([
      {
        label: "Clear",
        disabled: !stake,
        onClick: () => ((stakes[key] = 0), spot.set(0), redraw()),
      },
      ...denoms.map((n, i) => ({
        label: "+" + (n >= 1000 ? n / 1000 + "K" : String(n)),
        cls: "chip",
        style: chipStyle(set, i),
        disabled: stake >= cap || n > cap,
        onClick: (el) => {
          sound.chip();
          stakes[key] = Math.min(cap, stake + n);
          spot.set(stakes[key], { from: el, index: i, list: denoms });
          redraw();
        },
      })),
      {
        label: goLabel,
        cls: "red",
        disabled: stake < min || stake > stack,
        onClick: () => place(m, stakes[key]),
      },
    ]);
    $("#bet").textContent = fmt(stake);
    spot.set(stake, { list: denoms });
    takeChip = () => {
      const counts = breakdown(stake, denoms);
      const i = counts.findIndex((c) => c > 0);
      if (i < 0) return;
      sound.chip();
      stakes[key] = Math.max(0, stake - denoms[i]);
      spot.set(stakes[key]);
      redraw();
    };
  }

  function repeatButtons(m) {
    const me = m.seats[m.you];
    const { min, max } = limits(m);
    const stack = me.stack ?? 0;
    const key = m.mode === "race" ? "race" : m.stop;
    const stake = stakes[key] ?? Math.min(min * 2, max);
    buttons([
      {
        label: "Change bet",
        onClick: () => {
          picking = true;
          view.clearRound();
          bettingButtons(m);
        },
      },
      {
        label: m.mode === "solo" ? "Deal again" : "Bet again",
        cls: "red",
        disabled: stake < min || stake > Math.min(max, stack),
        onClick: () => place(m, stake),
      },
    ]);
    $("#bet").textContent = fmt(stake);
    // The same bet comes back out of the bank, ready to deal again.
    const denoms = DENOMS[key] || DENOMS.platform;
    const counts = breakdown(stake, denoms);
    let top = counts.length - 1;
    while (top > 0 && !counts[top]) top--;
    spot.set(stake, { list: denoms, from: $("#bank"), index: top });
  }

  // What the bottom row offers, given the table as it now stands.
  function controls(m) {
    const me = m.seats?.[m.you];
    if (!me) return buttons([]);
    if (m.phase === "waiting") return buttons(["Waiting for players to board"]);
    if (m.phase !== "betting") brokeSaid = false;
    if (m.phase === "betting") {
      if (pending && m.mode === "solo") return buttons([]);
      if (me.bet || pending) {
        pending = me.bet ? null : pending;
        return buttons([
          "Bet " +
            fmt(me.bet || pending.amount) +
            " placed · waiting for the deal",
        ]);
      }
      const { min } = limits(m);
      if ((me.stack ?? 0) < min) return broke(m);
      return hasPlayed && !picking ? repeatButtons(m) : bettingButtons(m);
    }
    if (m.phase === "play" && myTurn(m)) {
      const options = m.options || [];
      const r = m.round;
      const list = ["hit", "stand", "double", "split"];
      if (stopById(m.stop).rules.surrender) list.push("surrender");
      return buttons(
        list.map((a) => ({
          label: a[0].toUpperCase() + a.slice(1),
          cls: a === "hit" ? "red" : "",
          key: KEYS[a],
          disabled: !options.includes(a),
          onClick: () => act(m, a, r.serial),
        })),
      );
    }
    if (m.phase === "play" && m.round?.turn) {
      const p = m.round.players[m.round.turn.p];
      const seat = m.seats[typeof p?.id === "number" ? p.id : -1];
      if (seat) return buttons(["Waiting for " + seat.name]);
    }
    if (!mine(m) && m.round && m.phase !== "done")
      return buttons(["Sitting this one out"]);
    buttons([]);
  }

  function broke(m) {
    const me = m.seats[m.you];
    const chips = me.stack ?? 0;
    if (!brokeSaid) speak("broke");
    brokeSaid = true;
    const leave = { label: "Back to the station", onClick: () => end(null) };
    if (m.mode !== "solo") {
      if (account.mode === "account" && chips < 5)
        return buttons([
          { label: "Restart with 500 chips", cls: "red", onClick: reboard },
          leave,
        ]);
      return buttons(["Out of table chips", leave]);
    }
    if (chips < 5)
      return buttons([
        { label: "Restart with 500 chips", cls: "red", onClick: reboard },
      ]);
    return buttons(["Your bank is under this car's minimum", leave]);
  }

  async function reboard() {
    buttons(["Getting you 500 chips…"]);
    try {
      await account.reboard();
    } catch {
      return end("Could not restart just now. Try again in a moment.");
    }
    hasPlayed = false;
    picking = true;
    view.clearRound();
    if (conn.setChips) conn.setChips(account.profile.chips);
    else restart();
  }

  function act(m, a, serial) {
    const me = mine(m);
    const hand = me?.hands[m.round.turn.h];
    const t = hand ? total(hand.cards) : 0;
    if (a === "hit" && t >= 17) speak("hitHigh");
    else if (a === "stand" && t <= 12) speak("standLow");
    else if (a === "double" || a === "split" || a === "surrender") speak(a);
    actions.replaceChildren();
    conn.send({ t: "act", a, serial });
  }

  function results(m) {
    const s = summary(m);
    if (!s) return;
    let moment;
    if (s.blackjack) moment = "blackjack";
    else if (s.dealerBJ) moment = "dealerBlackjack";
    else if ((s.charlie || s.suited || s.trips) && LINES[hostId]?.twist)
      moment = "twist";
    else if (s.allBust) moment = null;
    else if (s.dealerBust && s.net > 0) moment = "dealerBust";
    else if (!s.surrendered)
      moment = s.net > 0 ? "win" : s.net < 0 ? "loss" : "push";
    if (s.net > 0) {
      wins++;
      losses = 0;
    } else if (s.net < 0) {
      losses++;
      wins = 0;
    }
    if (wins === 3) moment = "streakWin";
    else if (losses === 3) moment = "streakLoss";
    if (moment) speak(moment);
  }

  // Everything the host notices once a state has been drawn.
  function shown(m) {
    const prev = last;
    last = m;
    if (m.stop) setHost(stopById(m.stop).host);
    if (!prev) speak("greet");
    if (prev && m.mode !== "solo") {
      const count = (x) => (x.seats || []).filter(Boolean).length;
      if (count(m) > count(prev)) speak("join", false);
    }
    const r = m.round;
    if (r && r !== prev?.round) {
      const me = mine(m);
      if (me) {
        hasPlayed = true;
        picking = false;
      }
      me?.hands.forEach((h, i) => {
        const k = i + ":" + h.cards.join();
        if (total(h.cards) > 21 && !bustSaid.has(k)) {
          bustSaid.add(k);
          speak("bust");
        }
      });
      if (myTurn(m) && !myTurn(prev || {})) speak("turn", false);
      if (r.phase === "done" && prev?.round?.phase !== "done") {
        results(m);
        if (me)
          spot.settle(
            me.hands.reduce((s, h) => s + h.bet, 0),
            me.hands.reduce((s, h) => s + (h.net || 0), 0),
            { house: $("#house"), bank: $("#bank") },
          );
      } else if (me && r.phase !== "done")
        spot.set(me.hands.reduce((s, h) => s + h.bet, 0));
    }
    if (!r) bustSaid.clear();
    if (pending && (m.phase !== "betting" || m.seats?.[m.you]?.bet))
      pending = null;
    controls(m);
  }

  // Waiting on the player for twenty seconds gets a word from the host.
  const idle = setInterval(() => {
    const m = last;
    if (!m || !conn || main.hidden) return;
    const waiting =
      (m.phase === "betting" && !m.seats?.[m.you]?.bet && !pending) ||
      myTurn(m);
    if (!waiting) {
      lastInput = Date.now();
      idleSaid = false;
      return;
    }
    if (!idleSaid && Date.now() - lastInput > 20000) {
      idleSaid = true;
      speak("idle");
    }
  }, 1000);

  function receive(m) {
    if (m.t === "state") {
      m.at = Date.now();
      view.push(m);
    } else if (m.t === "you") {
      account.applyYou(m);
      for (const id of m.newStops || []) onNewStop(id);
      for (const id of m.achievements || []) onStamp(id);
    } else if (m.t === "emote") {
      if (m.seat === last?.you && Date.now() - ownEmoteAt < 2000) return;
      if (!EMOTES[m.e]) return;
      view.bubble(m.seat, EMOTES[m.e]);
      sound.emote();
    } else if (m.t === "shuffle") speak("shuffle", false);
  }

  function emoteBar(show) {
    emotes.hidden = !show;
    if (!show) return;
    emotes.replaceChildren(
      ...Object.entries(EMOTES).map(([e, text]) => {
        const b = document.createElement("button");
        b.textContent = text;
        b.onclick = () => {
          if (Date.now() - lastEmote < 2000 || !last) return;
          lastEmote = ownEmoteAt = Date.now();
          conn?.send({ t: "emote", e });
          view.bubble(last.you, text);
          sound.emote();
        };
        return b;
      }),
    );
  }

  function end(text) {
    leave();
    onEnd(text);
  }

  async function start(o) {
    leave();
    opts = o;
    last = null;
    pending = null;
    hasPlayed = false;
    picking = true;
    wins = losses = 0;
    bustSaid.clear();
    view.clear();
    spot.clear();
    quip.textContent = "";
    setHost(stopById(o.kind === "race" ? "platform" : o.stop).host);
    emoteBar(o.kind !== "solo");
    view.onShown = shown;
    buttons(["Boarding"]);
    const seat = {
      name: account.profile?.handle || "You",
      avatar: account.equipped("avatar"),
      back: account.equipped("back"),
      title: account.equipped("title"),
    };
    if (o.kind === "solo" && account.mode !== "account") {
      conn = playLocal(
        {
          stop: o.stop,
          seat,
          chips: account.profile.chips,
          saveChips: account.guestChips,
          hold: gate,
          quick: calm,
        },
        receive,
      );
      return;
    }
    let token = null;
    if (account.mode === "account") {
      try {
        token = await account.token();
      } catch {
        return end(
          "Could not sign you in to the table. Try again in a moment.",
        );
      }
    }
    if (opts !== o) return;
    const first = { t: o.kind };
    if (o.kind !== "race" && o.kind !== "join") first.stop = o.stop;
    if (o.kind === "join") first.code = o.code;
    if (o.race) first.race = true;
    if (token) first.token = token;
    else if (o.name) first.name = o.name;
    conn = connect(first, receive, (text) => {
      if (opts === o) end(text);
    });
  }

  function restart() {
    if (opts) start(opts);
  }

  function leave() {
    conn?.close();
    conn = null;
    opts = null;
    emotes.hidden = true;
    actions.replaceChildren();
  }

  return {
    start,
    leave,
    get playing() {
      return !!conn;
    },
    frame(t) {
      sprite?.frame(t, mood);
    },
    still() {
      sprite?.frame(0, mood, true);
    },
    // Redraws the bottom row, e.g. after the chip set changed.
    refresh() {
      if (last) controls(last);
    },
    destroy() {
      clearInterval(idle);
      view.destroy();
    },
  };
}
