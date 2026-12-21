// Who is playing and what they own. A 55GMS account keeps its chips on the
// site (every write goes through /api/blackjack); a guest keeps them in this
// browser's localStorage under rail.guest. Every page call goes to
// location.origin, because the page's <base> points at the CDN.
import { START_CHIPS, STOPS, stopsFor } from "./table.js";

const DEFAULTS = {
  back: "back-star",
  felt: "felt-green",
  chips: "chips-classic",
  avatar: "avatar-commuter",
  title: "title-passenger",
};
export const SLOTS = ["back", "felt", "chips", "avatar", "title"];

// Used when the catalogue cannot be fetched: the free defaults, and the
// stamps as the design lists them, so the book still has pages.
const FALLBACK = {
  slots: SLOTS,
  items: [
    { id: "back-star", slot: "back", name: "Night Star", price: 0 },
    { id: "felt-green", slot: "felt", name: "Platform Green", price: 0 },
    { id: "chips-classic", slot: "chips", name: "Classic", price: 0 },
    { id: "avatar-commuter", slot: "avatar", name: "Commuter", price: 0 },
    { id: "title-passenger", slot: "title", name: "Passenger", price: 0 },
  ],
  achievements: [
    ["first_win", "First Fare", "Win a hand.", 50],
    ["natural", "Natural", "Get a blackjack.", 100],
    ["express", "Express Line", "Win five hands in a row.", 250],
    [
      "charlie",
      "Five-Card Charlie",
      "Win with five cards in the Dining Car.",
      250,
    ],
    ["suited", "Special Delivery", "A suited blackjack in the Mail Car.", 250],
    ["ghost_train", "Ghost Train", "Win with 6-7-8 in the Ghost Car.", 500],
    ["double_trouble", "Double Trouble", "Win ten doubled hands.", 200],
    ["two_tickets", "Two Tickets", "Win every hand of a split.", 150],
    ["regular", "Regular", "Play 100 hands.", 300],
    ["commuter", "Commuter", "Play 1,000 hands.", 1500],
    ["high_roller", "High Roller", "Win 1,000 chips in one hand.", 500],
    ["end_of_line", "End of the Line", "Open the Last Stop.", 0],
    ["photo_finish", "Photo Finish", "Win an Express race.", 300],
  ].map(([id, name, text, reward]) => ({ id, name, text, reward })),
};

export let catalogue = FALLBACK;
export async function loadCatalogue() {
  try {
    const res = await fetch(
      location.origin + "/assets/json/blackjack-shop.json",
    );
    if (!res.ok) throw new Error(res.status);
    const data = await res.json();
    if (Array.isArray(data.items)) {
      catalogue = {
        slots: data.slots || SLOTS,
        items: data.items,
        achievements: data.achievements?.length
          ? data.achievements
          : FALLBACK.achievements,
      };
    }
  } catch {}
  return catalogue;
}
export const item = (id) => catalogue.items.find((i) => i.id === id);
export const itemsFor = (slot) =>
  catalogue.items.filter((i) => i.slot === slot);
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

// The profile everything draws from, in the shape /api/blackjack/me returns.
export let profile = null;
export let mode = "guest";
let session = null; // { token, expires, handle, uuid }

function sessionHeaders() {
  const headers = { "Content-Type": "application/json" };
  try {
    const saved = localStorage.getItem("gms-session");
    if (saved) headers["X-GMS-Session"] = saved;
  } catch {}
  return headers;
}

export class ApiError extends Error {
  constructor(status, code) {
    super(code || "error " + status);
    this.status = status;
    this.code = code;
  }
}
async function api(path, body) {
  const res = await fetch(location.origin + "/api/blackjack/" + path, {
    method: body === undefined ? "GET" : "POST",
    credentials: "include",
    headers: sessionHeaders(),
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
export async function token() {
  if (mode !== "account") return null;
  if (!session || expiry(session.expires) - Date.now() < 60_000)
    session = await api("token", {});
  return session.token;
}

// The day in UTC, as the server counts daily tickets.
const today = (offset = 0) =>
  new Date(Date.now() + offset * 864e5).toISOString().slice(0, 10);

function loadGuest() {
  let saved = null;
  try {
    saved = JSON.parse(localStorage.getItem("rail.guest"));
  } catch {}
  if (!saved || typeof saved !== "object") {
    // The old single-table bank becomes the guest's chips, once.
    let chips = START_CHIPS;
    try {
      const old = Number(localStorage.getItem("rail.bank"));
      if (old >= 1) chips = Math.floor(old);
      localStorage.removeItem("rail.bank");
    } catch {}
    saved = { chips, peak: chips, items: [], equipped: {}, daily: null };
  }
  saved.chips = Math.max(0, Math.floor(Number(saved.chips) || 0));
  saved.peak = Math.max(saved.chips, Math.floor(Number(saved.peak) || 0));
  saved.items = Array.isArray(saved.items) ? saved.items : [];
  saved.equipped =
    saved.equipped && typeof saved.equipped === "object" ? saved.equipped : {};
  return saved;
}
let guest = null;
function saveGuest() {
  try {
    localStorage.setItem("rail.guest", JSON.stringify(guest));
  } catch {}
}
function guestProfile() {
  const daily = guest.daily;
  return {
    handle: null,
    chips: guest.chips,
    peak: guest.peak,
    stops: stopsFor(guest.peak),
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
  return {
    handle: p.handle ?? null,
    chips: Math.floor(Number(p.chips) || 0),
    peak: Math.floor(Number(p.peak) || 0),
    stops: Array.isArray(p.stops) ? p.stops : stopsFor(Number(p.peak) || 0),
    items: Array.isArray(p.items) ? p.items : [],
    equipped: p.equipped || {},
    achievements: Array.isArray(p.achievements) ? p.achievements : [],
    stats: p.stats || null,
    daily: p.daily || { ready: false, streak: 0 },
  };
}

// Signs in through the page's 55GMS session, or falls back to a guest.
export async function init() {
  guest = loadGuest();
  try {
    session = await api("token", {});
    profile = normalise(await api("me"));
    mode = "account";
  } catch {
    session = null;
    mode = "guest";
    profile = guestProfile();
  }
  changed();
  return profile;
}

// What a slot shows: the equipped item, or the slot's default.
export function equipped(slot) {
  const id = profile?.equipped?.[slot];
  return id && owns(id) ? id : DEFAULTS[slot];
}
export function owns(id) {
  const it = item(id);
  if (!it) return Object.values(DEFAULTS).includes(id);
  if (it.price === 0) return true;
  return profile?.items?.includes(id) || false;
}
export function stopOpen(id) {
  return profile?.stops?.includes(id) || id === STOPS[0].id;
}
// Why an item cannot be bought yet, or "" when it can.
export function lockReason(it) {
  if (it.achievement) {
    const a = catalogue.achievements.find((x) => x.id === it.achievement);
    return "Unlock the achievement " + (a?.name || it.achievement);
  }
  if (it.stop && !stopOpen(it.stop)) {
    const s = STOPS.find((x) => x.id === it.stop);
    return "Unlock the " + (s?.name || it.stop) + " table first";
  }
  return "";
}

const NOTES = {
  chips: "Not enough chips.",
  locked: "Not on sale to you yet.",
  owned: "You already own that.",
  sign_in: "Sign in again to do that.",
};
export const errorText = (e) =>
  NOTES[e?.code] || "The shop isn't answering. Try again in a moment.";

export async function buy(id) {
  const it = item(id);
  if (!it) throw new ApiError(404, "unknown");
  if (mode === "account") {
    profile = normalise(await api("buy", { item: id }));
  } else {
    if (owns(id)) throw new ApiError(409, "owned");
    if (lockReason(it)) throw new ApiError(409, "locked");
    if (guest.chips < it.price) throw new ApiError(409, "chips");
    guest.chips -= it.price;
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
    profile = normalise(await api("equip", { item: id }));
  } else {
    guest.equipped[it.slot] = id;
    saveGuest();
    profile = guestProfile();
  }
  changed();
}

export const dailyPay = (streak) => Math.min(500, 100 + 50 * (streak - 1));
// Returns the chips granted.
export async function daily() {
  let granted;
  if (mode === "account") {
    const res = await api("daily", {});
    profile = normalise(res.profile);
    granted = res.granted;
  } else {
    if (guest.daily?.day === today()) throw new ApiError(409, "claimed");
    const streak = guest.daily?.day === today(-1) ? guest.daily.streak + 1 : 1;
    granted = dailyPay(streak);
    guest.daily = { day: today(), streak };
    guest.chips += granted;
    guest.peak = Math.max(guest.peak, guest.chips);
    saveGuest();
    profile = guestProfile();
  }
  changed();
  return granted;
}

export async function reboard() {
  if (mode === "account") profile = normalise(await api("reboard", {}));
  else {
    if (guest.chips >= 5) throw new ApiError(409, "chips");
    guest.chips = START_CHIPS;
    saveGuest();
    profile = guestProfile();
  }
  changed();
}

let board = null;
export async function leaderboard() {
  if (board && Date.now() - board.at < 30_000) return board.top;
  const res = await api("leaderboard");
  board = { at: Date.now(), top: res.top || [] };
  return board.top;
}

// A guest's solo table sets their chips. Returns the stops this opened.
export function guestChips(chips) {
  const before = stopsFor(guest.peak);
  guest.chips = Math.max(0, Math.floor(chips));
  guest.peak = Math.max(guest.peak, guest.chips);
  saveGuest();
  profile = guestProfile();
  changed();
  return stopsFor(guest.peak).filter((s) => !before.includes(s));
}

// An account update from the multiplayer server ({t:"you"}).
export function applyYou(m) {
  if (mode !== "account" || !profile) return;
  if (m.profile) profile = normalise(m.profile);
  else {
    if (typeof m.chips === "number") profile.chips = m.chips;
    if (typeof m.peak === "number") profile.peak = m.peak;
    if (Array.isArray(m.stops)) profile.stops = m.stops;
    if (Array.isArray(m.achievements))
      for (const a of m.achievements)
        if (!profile.achievements.includes(a)) profile.achievements.push(a);
  }
  changed();
}

// A name for guests at shared tables. Strangers see a made-up one anyway.
export function guestName(value) {
  if (value !== undefined)
    try {
      localStorage.setItem("rail.name", value);
    } catch {}
  try {
    return localStorage.getItem("rail.name") || "";
  } catch {
    return "";
  }
}
