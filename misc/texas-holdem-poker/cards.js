// Draws cards. Suits in the order of card & 3: clubs, diamonds, hearts, spades.
const PIPS = [
  "M12 2a4.6 4.6 0 0 1 4 6.9 4.6 4.6 0 1 1-2.6 8.2L15 22H9l1.6-4.9A4.6 4.6 0 1 1 8 8.9 4.6 4.6 0 0 1 12 2Z",
  "M12 2 20 12 12 22 4 12Z",
  "M12 21C5 15.5 2 12 2 8a5 5 0 0 1 10-1.5A5 5 0 0 1 22 8c0 4-3 7.5-10 13Z",
  "M12 2C5 8 2.5 11 2.5 14.5a4.5 4.5 0 0 0 8 2.8L9 22h6l-1.5-4.7a4.5 4.5 0 0 0 8-2.8C21.5 11 19 8 12 2Z",
];
const SUITS = ["clubs", "diamonds", "hearts", "spades"];
const RANKS = ["2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K", "A"];
const SPOKEN = { J: "Jack", Q: "Queen", K: "King", A: "Ace" };

export function cardElement(card) {
  const el = document.createElement("div");
  el.className = "card";
  el.setAttribute("role", "img");
  if (card === null) {
    el.classList.add("back");
    el.setAttribute("aria-label", "Face-down card");
    return el;
  }
  const rank = RANKS[card >> 2];
  const suit = card & 3;
  el.dataset.card = card;
  el.classList.toggle("red", suit === 1 || suit === 2);
  el.setAttribute("aria-label", `${SPOKEN[rank] || rank} of ${SUITS[suit]}`);
  el.innerHTML = `<b>${rank}</b><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${PIPS[suit]}"/></svg>`;
  return el;
}
