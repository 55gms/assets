// The station's boards: the line map, the shared-table and race lobbies,
// the kiosk, the stamp book and the timetable of top riders. Each opens in
// one panel over the station.
import { host as hostSprite, preview } from "./pixels.js";
import { STOPS, stopById } from "./table.js";
import * as account from "./account.js";
import * as sound from "./sound.js";

const $ = (s) => document.querySelector(s);
const fmt = (n) => Math.floor(n).toLocaleString("en-US");
function el(tag, cls, text) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text !== undefined) node.textContent = text;
  return node;
}
function button(label, onClick, cls = "") {
  const b = el("button", cls, label);
  b.onclick = onClick;
  return b;
}

const SLOT_NAMES = {
  back: "Card backs",
  felt: "Felts",
  chips: "Chips",
  avatar: "Portraits",
  title: "Titles",
};

export function createMenu({ board, toast, signIn }) {
  const panel = $("#panel"),
    title = $("#panel-title"),
    body = $("#panel-body");
  let onClose = null;

  function open(heading, ...children) {
    title.textContent = heading;
    body.replaceChildren(...children);
    body.scrollTop = 0;
    panel.hidden = false;
    $("#panel-close").focus();
  }
  function close() {
    panel.hidden = true;
    onClose?.();
    onClose = null;
  }
  $("#panel-close").onclick = close;

  function signInNote(text) {
    const p = el("p", "note");
    p.append(text + " ", button("Sign in", signIn, "link"));
    return p;
  }

  // A guest's name at shared tables. Accounts sit as their handle.
  function nameField() {
    if (account.mode === "account") return el("span");
    const label = el("label", "field", "Your name at the table ");
    const input = el("input");
    input.maxLength = 12;
    input.placeholder = "Passenger";
    input.value = account.guestName();
    input.oninput = () =>
      account.guestName(input.value.replace(/[^\p{L}\p{N} _.'-]/gu, ""));
    label.append(input);
    return label;
  }
  function codeField(go) {
    const form = el("form", "code");
    const input = el("input");
    input.maxLength = 6;
    input.placeholder = "ENTER CODE";
    input.autocomplete = "off";
    input.spellcheck = false;
    input.setAttribute("aria-label", "Table code");
    input.oninput = () =>
      (input.value = input.value.toUpperCase().replace(/[^A-Z0-9]/g, ""));
    const join = el("button", "", "Join with code");
    join.type = "submit";
    form.onsubmit = (e) => {
      e.preventDefault();
      if (input.value.length === 6) go(input.value);
    };
    form.append(input, join);
    return form;
  }

  // The six stops as tickets along a track. `actions(stop)` gives the
  // buttons for an open stop; `locked(stop)` says why one is shut.
  function line(actions, locked) {
    const list = el("ol", "line");
    for (const stop of STOPS) {
      const why = locked(stop);
      const li = el("li", "stop" + (why ? " locked" : ""));
      const face = hostSprite(stop.host);
      face.canvas.className = "face";
      const text = el("div", "about");
      text.append(
        el("h3", "", stop.name),
        el("p", "limits", "Bets " + fmt(stop.min) + "–" + fmt(stop.max)),
        el("p", "twist", stop.twist),
      );
      const foot = el("div", "go");
      if (why) foot.append(el("p", "lock", why));
      else foot.append(...actions(stop));
      li.append(face.canvas, text, foot);
      list.append(li);
    }
    return list;
  }
  function peakNote() {
    const p = account.profile;
    const next = STOPS.find((s) => !account.stopOpen(s.id));
    return el(
      "p",
      "note",
      "Best bank " +
        fmt(p.peak) +
        (next
          ? ". Next table to unlock: " +
            next.name +
            ", at a bank of " +
            fmt(next.unlock) +
            "."
          : ". Every table is unlocked."),
    );
  }
  const unlockText = (stop) =>
    "Locked · reach a bank of " + fmt(stop.unlock) + " to unlock";

  function soloLine() {
    open(
      "Play solo",
      peakNote(),
      line(
        (stop) => [
          button(
            "Play",
            () => (close(), board({ kind: "solo", stop: stop.id })),
            "red",
          ),
        ],
        (stop) => (account.stopOpen(stop.id) ? "" : unlockText(stop)),
      ),
    );
  }

  function sharedLine() {
    const guest = account.mode !== "account";
    const intro = el(
      "p",
      "note",
      guest
        ? "Up to five players at a table. Quick join puts you at a public table. Host makes a private table and gives you a code for friends to join. Guests play with 500 chips that last the visit."
        : "Up to five players at a table. Quick join puts you at a public table. Host makes a private table and gives you a code for friends to join. You bet your own chips.",
    );
    const join = el("div", "row-tools");
    join.append(
      nameField(),
      codeField((code) => {
        close();
        board({ kind: "join", code, name: account.guestName() });
      }),
    );
    open(
      "Multiplayer",
      intro,
      join,
      guest
        ? signInNote("Guests can only play at the first table.")
        : el("span"),
      line(
        (stop) => [
          button(
            "Quick join",
            () => (
              close(),
              board({ kind: "quick", stop: stop.id, name: account.guestName() })
            ),
            "red",
          ),
          button(
            "Host (get a code)",
            () => (
              close(),
              board({ kind: "host", stop: stop.id, name: account.guestName() })
            ),
          ),
        ],
        (stop) =>
          guest && stop.id !== "platform"
            ? "Sign in to sit here"
            : account.stopOpen(stop.id)
              ? ""
              : unlockText(stop),
      ),
    );
  }

  function race() {
    const how = el("div", "rules");
    how.append(
      el(
        "p",
        "",
        "Multiplayer race for two to four players. Everyone starts with 1,000 race chips; your own chips stay in your pocket.",
      ),
      el(
        "p",
        "",
        "Ten hands at platform rules, bets 10 to 500. Miss a bet and you bet the minimum.",
      ),
      el(
        "p",
        "",
        "The biggest stack after hand ten wins. With two or more signed-in riders, the winner takes 250 real chips.",
      ),
    );
    const buttons = el("div", "row-tools");
    buttons.append(
      button(
        "Quick race",
        () => (close(), board({ kind: "race", name: account.guestName() })),
        "red",
      ),
      button(
        "Host a race (get a code)",
        () => (
          close(),
          board({
            kind: "host",
            stop: "platform",
            race: true,
            name: account.guestName(),
          })
        ),
      ),
    );
    const join = el("div", "row-tools");
    join.append(
      nameField(),
      codeField(
        (code) => (
          close(),
          board({ kind: "join", code, name: account.guestName() })
        ),
      ),
    );
    open("Race", how, buttons, join);
  }

  function shop(slot = "back") {
    const tabs = el("div", "tabs");
    tabs.setAttribute("role", "tablist");
    for (const s of account.catalogue.slots || account.SLOTS) {
      const t = button(SLOT_NAMES[s] || s, () => shop(s));
      t.setAttribute("role", "tab");
      t.setAttribute("aria-selected", s === slot);
      tabs.append(t);
    }
    const wallet = el(
      "p",
      "note",
      "Your chips: " +
        fmt(account.profile.chips) +
        ". Win chips at the tables and spend them here.",
    );
    const grid = el("ul", "shelf");
    const items = account
      .itemsFor(slot)
      .slice()
      .sort(
        (a, b) =>
          (a.price ?? Infinity) - (b.price ?? Infinity) ||
          String(a.name || a.id).localeCompare(String(b.name || b.id)),
      );
    for (const it of items) {
      const li = el("li", "item");
      const pic = preview(slot, it.id);
      if (pic) {
        pic.classList.add("pic");
        li.append(pic);
      } else li.append(el("span", "pic title-plate", it.name));
      li.append(el("b", "", it.name || it.id));
      const blurb = it.description || it.text;
      if (blurb) li.append(el("small", "", blurb));
      const using = account.equipped(slot) === it.id;
      const why = account.lockReason(it);
      if (using) li.append(button("In use", () => {}, "using"));
      else if (account.owns(it.id))
        li.append(button("Use", () => run(() => account.equip(it.id), slot)));
      else if (why) li.append(el("p", "lock", why));
      else {
        const b = button("Buy · " + fmt(it.price), () =>
          run(async () => {
            await account.buy(it.id);
            sound.buy();
            toast("Bought " + it.name);
            await account.equip(it.id).catch(() => {});
          }, slot),
        );
        b.className = "red";
        b.disabled = account.profile.chips < it.price;
        li.append(b);
      }
      if (using) li.classList.add("using");
      grid.append(li);
    }
    const parts = [tabs, wallet];
    if (account.mode !== "account")
      parts.push(signInNote("Guests' purchases stay in this browser."));
    parts.push(
      items.length ? grid : el("p", "note", "Nothing on this shelf yet."),
    );
    open("Shop", ...parts);
    body.querySelector('[aria-selected="true"]')?.focus();
  }
  async function run(task, slot) {
    body.querySelectorAll(".shelf button").forEach((b) => (b.disabled = true));
    try {
      await task();
    } catch (e) {
      toast(account.errorText(e));
    }
    shop(slot);
  }

  function stamps() {
    const parts = [];
    const p = account.profile;
    if (account.mode !== "account")
      parts.push(signInNote("Achievements are saved on 55GMS accounts."));
    else if (p.stats)
      parts.push(
        el(
          "p",
          "note",
          [
            "Hands " + fmt(p.stats.hands || 0),
            "won " + fmt(p.stats.wins || 0),
            "blackjacks " + fmt(p.stats.blackjacks || 0),
            "best streak " + fmt(p.stats.bestStreak || 0),
            "races won " + fmt(p.stats.racesWon || 0),
          ].join(" · "),
        ),
      );
    const book = el("ul", "book");
    for (const a of account.catalogue.achievements) {
      const got = p.achievements.includes(a.id);
      const li = el("li", "stamp-card" + (got ? " got" : ""));
      li.append(el("b", "", a.name), el("small", "", a.text || ""));
      const prize = [];
      if (a.reward) prize.push("+" + fmt(a.reward) + " chips");
      const gift =
        account.item(a.item) ||
        account.catalogue.items.find((i) => i.achievement === a.id);
      if (gift) prize.push(gift.name);
      if (prize.length)
        li.append(el("span", "prize", "Reward: " + prize.join(" + ")));
      if (got) li.append(el("i", "inked", "Unlocked"));
      book.append(li);
    }
    open("Achievements", ...parts, book);
  }

  async function ranks() {
    const status = el("p", "note", "Loading the leaderboard…");
    open(
      "Leaderboard",
      account.mode !== "account"
        ? signInNote("Sign in to get on the leaderboard.")
        : el("span"),
      status,
    );
    let top;
    try {
      top = await account.leaderboard();
    } catch {
      status.textContent = "The leaderboard couldn't load. Try again later.";
      return;
    }
    if (panel.hidden || title.textContent !== "Leaderboard") return;
    if (!top.length) {
      status.textContent = "Nobody has played yet. Be first.";
      return;
    }
    status.textContent = "Ranked by best bank ever reached.";
    const list = el("ol", "ranks");
    top.forEach((r, i) => {
      const li = el("li", r.handle === account.profile.handle ? "me" : "");
      li.append(el("span", "place", String(i + 1)));
      const pic = preview("avatar", r.avatar || "avatar-commuter");
      li.append(pic);
      const who = el("div", "who");
      who.append(
        el("b", "", "@" + r.handle),
        el("small", "", account.titleName(r.title) || ""),
      );
      li.append(who);
      li.append(
        el("span", "peak", fmt(r.peak)),
        el("small", "stopname", r.stop ? stopById(r.stop).name : ""),
      );
      list.append(li);
    });
    status.after(list);
  }

  return {
    soloLine,
    sharedLine,
    race,
    shop,
    stamps,
    ranks,
    close,
    get open() {
      return !panel.hidden;
    },
  };
}
