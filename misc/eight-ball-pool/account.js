// Who is playing and what they own. A 55GMS account keeps its coins on the
// site (every write goes through /api/pool, and the multiplayer server
// reports every result that pays); a guest keeps them in this browser's
// localStorage under pool.guest and never brings them to an account. Page
// calls go to location.origin, because the page's <base> points at the CDN.
import { RIVALS, REMATCH_SHARE } from "./league.js";

export const SLOTS = ["cue", "felt", "balls", "cat", "title"];
export const DEFAULTS = {
  cue: "cue-house",
  felt: "felt-green",
  balls: "balls-classic",
  cat: "cat-tabby",
  title: "title-regular",
};

// Used when the catalogue cannot be fetched: the free defaults, and the
// achievements as the design lists them, so every page still has something.
const FALLBACK = {
  slots: SLOTS,
  items: [
    { id: "cue-house", slot: "cue", name: "House Cue", price: 0 },
    { id: "felt-green", slot: "felt", name: "Hall Green", price: 0 },
    { id: "balls-classic", slot: "balls", name: "Classic Set", price: 0 },
    { id: "cat-tabby", slot: "cat", name: "Ginger Tabby", price: 0 },
    { id: "title-regular", slot: "title", name: "Regular", price: 0 },
  ],
  achievements: [
    ["first_win", "First Rack", "Win a game.", 50],
    ...RIVALS.map((r) => [r.id, "Beat " + r.name, "Beat " + r.name + ".", 100]),
    ["combo", "Two in One", "Sink two of your balls with one shot and win.", 100],
    ["break_eight", "Lucky Break", "Sink the 8 on the break.", 300],
    ["run_out", "Run Out", "Win without giving up the table.", 400],
    ["streak5", "Table Boss", "Win five in a row at an online table.", 300],
    ["online10", "Regular", "Win ten online games against accounts.", 200],
    ["hundred", "Hall Fixture", "Win a hundred games.", 1000],
  ].map(([id, name, text, reward]) => ({ id, name, text, reward })),
};

export let catalogue = FALLBACK;
export async function loadCatalogue() {
  try {
    const res = await fetch(location.origin + "/assets/json/pool-shop.json");
    if (!res.ok) throw new Error(res.status);
    const data = await res.json();
    if (Array.isArray(data.items) && data.items.length) {
      catalogue = {
        slots: Array.isArray(data.slots) ? data.slots : SLOTS,
        items: data.items.filter((i) => i && typeof i.id === "string"),
        achievements: Array.isArray(data.achievements)
          ? data.achievements
          : FALLBACK.achievements,
      };
    }
  } catch {}
  changed();
  return catalogue;
}
export const item = (id) => catalogue.items.find((i) => i.id === id) || null;
export const itemsFor = (slot) =>
  catalogue.items.filter((i) => i.slot === slot);
export const achievement = (id) =>
  catalogue.achievements.find((a) => a.id === id) || null;
// A title's words: the catalogue's name, else the id read aloud.
export function titleName(id) {
  if (!id) return "";
  const known = item(id);
  if (known) return known.name;
  return id
    .replace(/^title-/, "")
    .replace(/[-_]+/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

const listeners = new Set();
export const onChange = (fn) => listeners.add(fn);
const changed = () => listeners.forEach((fn) => fn(profile));

export let profile = null;
export let mode = "guest";
let session = null; // { token, expires, handle, uuid }

function headers() {
  const h = { "Content-Type": "application/json" };
  try {
    const saved = localStorage.getItem("gms-session");
    if (saved) h["X-GMS-Session"] = saved;
  } catch {}
  return h;
}

export class ApiError extends Error {
  constructor(status, code) {
    super(code || "error " + status);
    this.status = status;
    this.code = code;
  }
}
async function api(path, body) {
  const res = await fetch(location.origin + "/api/pool/" + path, {
    method: body === undefined ? "GET" : "POST",
    credentials: "include",
    headers: headers(),
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout?.(8000),
  });
  let data = null;
  try {
    data = await res.json();
  } catch {}
  if (!res.ok) throw new ApiError(res.status, data?.error);
  return data;
}

const expiry = (value) =>
  typeof value === "number"
    ? value < 1e12
      ? value * 1000
      : value
    : Date.parse(value) || 0;

// A token for the multiplayer server, fresh for at least a minute more.
// Guests, and accounts whose token call fails, get null.
export async function token() {
  if (mode !== "account") return null;
  try {
    if (!session || expiry(session.expires) - Date.now() < 60_000)
      session = await api("token", {});
    return session?.token || null;
  } catch {
    return null;
  }
}

// Rivals open in order: Pip always, then each one after a beaten one.
export function openFor(beaten) {
  return RIVALS.filter(
    (r, i) => i === 0 || beaten.includes(RIVALS[i - 1].id),
  ).map((r) => r.id);
}

// The day in UTC, as the server counts daily tickets.
const today = (offset = 0) =>
  new Date(Date.now() + offset * 864e5).toISOString().slice(0, 10);
export const dailyPay = (streak) => Math.min(250, 50 + 25 * (streak - 1));

function loadGuest() {
  let saved = null;
  try {
    saved = JSON.parse(localStorage.getItem("pool.guest"));
  } catch {}
  if (!saved || typeof saved !== "object") saved = {};
  const known = RIVALS.map((r) => r.id);
  return {
    coins: Math.max(0, Math.floor(Number(saved.coins) || 0)),
    beaten: Array.isArray(saved.beaten)
      ? saved.beaten.filter((id) => known.includes(id))
      : [],
    items: Array.isArray(saved.items)
      ? saved.items.filter((id) => typeof id === "string")
      : [],
    equipped:
      saved.equipped && typeof saved.equipped === "object"
        ? saved.equipped
        : {},
    daily:
      saved.daily && typeof saved.daily.day === "string" ? saved.daily : null,
  };
}
let guest = null;
function saveGuest() {
  try {
    localStorage.setItem("pool.guest", JSON.stringify(guest));
  } catch {}
}
function guestProfile() {
  const daily = guest.daily;
  return {
    handle: null,
    coins: guest.coins,
    beaten: guest.beaten,
    open: openFor(guest.beaten),
    items: guest.items,
    equipped: guest.equipped,
    achievements: [],
    stats: null,
    daily: {
      ready: daily?.day !== today(),
      streak:
        daily?.day === today() || daily?.day === today(-1) ? daily.streak : 0,
    },
  };
}

function normalise(p) {
  const beaten = Array.isArray(p.beaten) ? p.beaten : [];
  return {
    handle: p.handle ?? profile?.handle ?? null,
    coins: Math.floor(Number(p.coins) || 0),
    beaten,
    open: Array.isArray(p.open) ? p.open : openFor(beaten),
    items: Array.isArray(p.items) ? p.items : [],
    equipped: p.equipped && typeof p.equipped === "object" ? p.equipped : {},
    achievements: Array.isArray(p.achievements) ? p.achievements : [],
    stats: p.stats || null,
    daily: p.daily || { ready: false, streak: 0 },
  };
}

// Signs in through the page's 55GMS session, or falls back to a guest.
// Any failure, a disabled feature (503) included, means guest.
export async function init() {
  guest = loadGuest();
  try {
    session = await api("token", {});
    profile = normalise(await api("me"));
    profile.handle ||= session?.handle || null;
    mode = "account";
  } catch {
    session = null;
    mode = "guest";
    profile = guestProfile();
  }
  changed();
  return profile;
}

export const isOpen = (id) =>
  id === RIVALS[0].id || profile?.open?.includes(id) || false;
export const isBeaten = (id) => profile?.beaten?.includes(id) || false;

export function owns(id) {
  const it = item(id);
  if (!it) return Object.values(DEFAULTS).includes(id);
  if (it.price === 0) return true;
  return profile?.items?.includes(id) || false;
}
// What a slot shows: the equipped item, or the slot's default.
export function equipped(slot) {
  const id = profile?.equipped?.[slot];
  return id && owns(id) ? id : DEFAULTS[slot];
}
export const looks = () =>
  Object.fromEntries(SLOTS.map((slot) => [slot, equipped(slot)]));

// Why an item cannot be bought yet, or "" when it can.
export function lockReason(it) {
  if (it.achievement) {
    const a = achievement(it.achievement);
    return "Earned with " + (a?.name || it.achievement);
  }
  if (it.rival && !isBeaten(it.rival)) {
    const r = RIVALS.find((x) => x.id === it.rival);
    return "Beat " + (r?.name || it.rival) + " first";
  }
  return "";
}

const NOTES = {
  coins: "Not enough coins.",
  locked: "Not on sale to you yet.",
  owned: "You already own that.",
  sign_in: "Sign in again to do that.",
  claimed: "Already punched today.",
};
export const errorText = (e) =>
  NOTES[e?.code] || "The counter isn't answering. Try again in a moment.";

const fromReply = (res) => normalise(res?.profile || res);

export async function buy(id) {
  const it = item(id);
  if (!it) throw new ApiError(404, "unknown");
  if (mode === "account") {
    profile = fromReply(await api("buy", { item: id }));
  } else {
    if (owns(id)) throw new ApiError(409, "owned");
    if (lockReason(it)) throw new ApiError(409, "locked");
    if (guest.coins < (it.price ?? Infinity)) throw new ApiError(409, "coins");
    guest.coins -= it.price;
    guest.items.push(id);
    saveGuest();
    profile = guestProfile();
  }
  changed();
}

export async function equip(id) {
  const it = item(id);
  if (!it || !owns(id)) throw new ApiError(409, "locked");
  if (mode === "account") {
    profile = fromReply(await api("equip", { item: id }));
  } else {
    guest.equipped[it.slot] = id;
    saveGuest();
    profile = guestProfile();
  }
  changed();
}

// Punches the daily ticket. Returns the coins granted.
export async function daily() {
  let granted;
  if (mode === "account") {
    const res = await api("daily", {});
    profile = fromReply(res);
    granted = Number(res?.granted ?? res?.coins ?? 0);
  } else {
    if (guest.daily?.day === today()) throw new ApiError(409, "claimed");
    const streak = guest.daily?.day === today(-1) ? guest.daily.streak + 1 : 1;
    granted = dailyPay(streak);
    guest.daily = { day: today(), streak };
    guest.coins += granted;
    saveGuest();
    profile = guestProfile();
  }
  changed();
  return granted;
}

let board = null;
export async function leaderboard() {
  if (board && Date.now() - board.at < 30_000) return board.top;
  const res = await api("leaderboard");
  board = { at: Date.now(), top: Array.isArray(res?.top) ? res.top : [] };
  return board.top;
}

// A guest's win against a rival, decided in this browser. Returns what it
// paid and the rival it opened, in the shape of the server's {t:"you"}.
export function guestWin(rivalId) {
  const rival = RIVALS.find((r) => r.id === rivalId);
  if (mode !== "guest" || !rival) return null;
  const first = !guest.beaten.includes(rival.id);
  const paid = first ? rival.purse : Math.round(rival.purse * REMATCH_SHARE);
  const before = openFor(guest.beaten);
  if (first) guest.beaten.push(rival.id);
  guest.coins += paid;
  saveGuest();
  profile = guestProfile();
  changed();
  const opened = profile.open.filter((id) => !before.includes(id));
  return {
    coins: guest.coins,
    paid,
    open: profile.open,
    newRival: opened[0] || null,
    achievements: [],
  };
}

// An account update from the multiplayer server ({t:"you"}).
export function applyYou(m) {
  if (mode !== "account" || !profile) return;
  if (m.profile) profile = normalise(m.profile);
  else {
    if (typeof m.coins === "number") profile.coins = m.coins;
    if (Array.isArray(m.beaten)) profile.beaten = m.beaten;
    if (Array.isArray(m.open)) profile.open = m.open;
    if (Array.isArray(m.achievements))
      for (const a of m.achievements)
        if (!profile.achievements.includes(a)) profile.achievements.push(a);
  }
  changed();
}

export function signIn() {
  try {
    window.top.location.href = "/login";
  } catch {
    location.href = location.origin + "/login";
  }
}
