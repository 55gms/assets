// The hall's front desk: the account strip and daily ticket on the title
// screen, the League ladder, the Shop and the Trophies cabinet.
import { RIVALS, REMATCH_SHARE } from "./league.js";
import * as account from "./account.js";
import { portrait, RIVAL_LOOKS } from "./looks.js";
import { preview } from "./draw.js";
import { sound } from "./sound.js";

const $ = (id) => document.getElementById(id);
const TAB_NAMES = {
  cue: "Cues",
  felt: "Cloth",
  balls: "Balls",
  cat: "Cats",
  title: "Titles",
};
const el = (tag, className, text) => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
};
const coins = (n) => Number(n || 0).toLocaleString();

export function setupMenus({ playRival }) {
  const dialogs = ["league", "shop", "trophies"].map($);
  for (const d of dialogs)
    for (const close of d.querySelectorAll("[data-close]"))
      close.onclick = () => d.close();

  // The strip in the corner of the title screen.
  function strip() {
    const p = account.profile;
    if (!p) return;
    const signedIn = account.mode === "account";
    const svg = $("account").querySelector("svg.portrait");
    const fresh = portrait({ cat: account.equipped("cat") });
    svg.replaceWith(fresh);
    $("who").replaceChildren(
      el("strong", "", signedIn ? "@" + (p.handle || "you") : "Guest"),
      el("small", "", account.titleName(account.equipped("title"))),
    );
    $("coins").textContent = coins(p.coins);
    $("coins").setAttribute("aria-label", coins(p.coins) + " coins");
    $("signin").hidden = signedIn;
    const ticket = $("ticket");
    const ready = p.daily?.ready;
    const next = account.dailyPay((ready ? p.daily?.streak || 0 : 0) + 1);
    ticket.disabled = !ready;
    ticket.textContent = ready
      ? "Daily ticket · +" + next
      : "Ticket punched · day " + (p.daily?.streak || 1);
    ticket.title = ready
      ? "Punch today's ticket. Come back tomorrow for a bigger one."
      : "Come back tomorrow (UTC) to keep your streak.";
  }

  $("signin").onclick = account.signIn;
  $("ticket").onclick = async () => {
    const ticket = $("ticket");
    ticket.disabled = true;
    try {
      const granted = await account.daily();
      sound("buy");
      flash($("ticketNote"), "+" + coins(granted) + " coins. See you tomorrow.");
    } catch (e) {
      flash($("ticketNote"), account.errorText(e));
      strip();
    }
  };

  function flash(node, text) {
    node.textContent = text;
    node.hidden = false;
    clearTimeout(node.timer);
    node.timer = setTimeout(() => (node.hidden = true), 3200);
  }

  // The League: six rooms, each locked until the one before is beaten.
  function ladder(highlight) {
    const list = $("ladder");
    list.replaceChildren(
      ...RIVALS.map((r, i) => {
        const open = account.isOpen(r.id);
        const beaten = account.isBeaten(r.id);
        const li = el("li");
        const card = el("button", "rival");
        card.type = "button";
        card.dataset.id = r.id;
        card.style.setProperty("--accent", RIVAL_LOOKS[r.id].bandana);
        card.classList.toggle("locked", !open);
        card.classList.toggle("beaten", beaten);
        card.classList.toggle("new", r.id === highlight);
        const art = portrait({ rival: r.id });
        const text = el("span", "text");
        text.append(
          el("small", "room", i + 1 + " · " + r.room),
          el("strong", "", r.name),
          el("span", "rule", r.rule),
        );
        const purse = beaten
          ? "Rematch · " + coins(Math.round(r.purse * REMATCH_SHARE))
          : "Purse · " + coins(r.purse);
        const tag = el(
          "span",
          "tag",
          open
            ? beaten
              ? "Beaten"
              : "Open"
            : "Beat " + RIVALS[i - 1].name + " to open",
        );
        text.append(el("span", "purse", purse), tag);
        card.append(art, text);
        if (!open) card.setAttribute("aria-disabled", "true");
        card.onclick = () => {
          if (!open) return;
          $("league").close();
          playRival(r.id);
        };
        li.append(card);
        return li;
      }),
    );
    if (account.mode !== "account")
      $("leagueNote").textContent =
        "Playing as a guest: coins stay in this browser.";
    else $("leagueNote").textContent = "";
  }
  function showLeague(highlight) {
    ladder(highlight);
    $("league").showModal();
    const first =
      $("ladder").querySelector(".new") ||
      [...$("ladder").querySelectorAll(".rival:not(.locked)")].pop();
    first?.focus();
  }
  $("cpu").onclick = () => showLeague();

  // The Shop: a tab per slot, every item previewed by its id.
  let slot = "cue";
  function shop() {
    const tabs = $("shopTabs");
    tabs.replaceChildren(
      ...account.catalogue.slots
        .filter((s) => TAB_NAMES[s])
        .map((s) => {
          const tab = el("button", "tab", TAB_NAMES[s]);
          tab.type = "button";
          tab.setAttribute("role", "tab");
          tab.setAttribute("aria-selected", String(s === slot));
          tab.onclick = () => {
            slot = s;
            shop();
            tabs.querySelector('[aria-selected="true"]')?.focus();
          };
          return tab;
        }),
    );
    $("shopCoins").textContent = coins(account.profile?.coins) + " coins";
    const items = account.itemsFor(slot);
    $("shopItems").replaceChildren(...items.map(card));
  }
  function card(it) {
    const li = el("li", "item");
    const owned = account.owns(it.id);
    const on = account.equipped(it.slot) === it.id;
    li.classList.toggle("on", on);
    li.append(previewOf(it));
    li.append(el("strong", "", it.name || it.id));
    if (it.description) li.append(el("small", "", it.description));
    const action = el("button");
    action.type = "button";
    const locked = owned ? "" : account.lockReason(it);
    if (on) {
      action.textContent = "In use";
      action.disabled = true;
    } else if (owned) {
      action.textContent = "Use";
      action.onclick = () => act(() => account.equip(it.id), "");
    } else if (locked) {
      action.textContent = locked;
      action.disabled = true;
      action.className = "lock";
    } else {
      action.textContent = "Buy · " + coins(it.price);
      action.className = "primary";
      action.disabled = (account.profile?.coins || 0) < it.price;
      action.onclick = () =>
        act(async () => {
          await account.buy(it.id);
          await account.equip(it.id).catch(() => {});
        }, "buy");
    }
    li.append(action);
    return li;
  }
  function previewOf(it) {
    const box = el("div", "preview " + it.slot);
    if (it.slot === "cat") box.append(portrait({ cat: it.id }));
    else if (it.slot === "title") box.append(el("span", "plate", it.name || it.id));
    else {
      const canvas = document.createElement("canvas");
      canvas.setAttribute("aria-hidden", "true");
      // Ids the game doesn't know draw as the slot's default.
      preview(canvas, it.id, it.slot);
      box.append(canvas);
    }
    return box;
  }
  async function act(run, effect) {
    try {
      await run();
      if (effect) sound(effect);
      $("shopNote").textContent = "";
    } catch (e) {
      $("shopNote").textContent = account.errorText(e);
    }
    shop();
  }
  $("shopButton").onclick = () => {
    shop();
    $("shop").showModal();
  };

  // Trophies: achievements, and the hall's leaderboard.
  let pane = "achievements";
  async function trophies() {
    for (const tab of document.querySelectorAll("#trophyTabs [data-pane]"))
      tab.setAttribute("aria-selected", String(tab.dataset.pane === pane));
    const body = $("trophyBody");
    if (pane === "achievements") {
      if (account.mode !== "account") {
        const signIn = el("button", "primary", "Sign in");
        signIn.type = "button";
        signIn.onclick = account.signIn;
        body.replaceChildren(
          el("p", "", "Trophies are kept on 55GMS accounts. Sign in to start earning them."),
          signIn,
        );
        return;
      }
      const got = account.profile?.achievements || [];
      const list = el("ul", "trophies");
      list.append(
        ...account.catalogue.achievements.map((a) => {
          const row = el("li", "trophy");
          row.classList.toggle("got", got.includes(a.id));
          row.append(
            el("strong", "", a.name),
            el("small", "", a.text || ""),
            el(
              "span",
              "reward",
              (a.reward ? "+" + coins(a.reward) : "") +
                (a.item ? (a.reward ? " · " : "") + (account.item(a.item)?.name || a.item) : ""),
            ),
          );
          return row;
        }),
      );
      body.replaceChildren(
        el("p", "count", got.length + " of " + account.catalogue.achievements.length),
        list,
      );
      return;
    }
    body.replaceChildren(el("p", "", "Reading the board…"));
    try {
      const top = await account.leaderboard();
      if (pane !== "leaders") return;
      if (!top.length)
        return body.replaceChildren(el("p", "", "Nobody on the board yet."));
      const list = el("ol", "leaders");
      list.append(
        ...top.map((row) => {
          const li = el("li");
          li.append(
            portrait({ cat: row.cat || null }),
            el("strong", "", "@" + row.handle),
            el("small", "", account.titleName(row.title) || ""),
            el(
              "span",
              "stats",
              (row.beaten ?? 0) + "/6 rivals · " + (row.onlineWins ?? 0) + " online",
            ),
          );
          return li;
        }),
      );
      body.replaceChildren(list);
    } catch {
      if (pane === "leaders")
        body.replaceChildren(el("p", "", "The board isn't answering. Try again later."));
    }
  }
  for (const tab of document.querySelectorAll("#trophyTabs [data-pane]"))
    tab.onclick = () => {
      pane = tab.dataset.pane;
      trophies();
    };
  $("trophyButton").onclick = () => {
    trophies();
    $("trophies").showModal();
  };

  account.onChange(() => {
    strip();
    if ($("league").open) ladder();
    if ($("shop").open) shop();
    if ($("trophies").open && pane === "achievements") trophies();
  });

  return {
    refresh: strip,
    league: showLeague,
    closeAll() {
      for (const d of dialogs) if (d.open) d.close();
    },
  };
}
