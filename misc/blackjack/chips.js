// The bet on the felt: a stack of chips, one column per colour, with the
// amount beside it. Chips fly in from the rail as they're added, and when
// a hand ends the dealer pays a matching stack or sweeps yours away.
import { chipSide, CHIP_STEP } from "./pixels.js";
import * as sound from "./sound.js";

const fmt = (n) => Math.floor(n).toLocaleString("en-US");
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));

// The fewest chips that make `amount`, biggest first; any odd remainder
// (a 3:2 payout) is rounded up to one more of the smallest chip.
export function breakdown(amount, denoms) {
  const counts = denoms.map(() => 0);
  let left = Math.max(0, Math.floor(amount));
  for (let i = denoms.length - 1; i >= 0; i--) {
    counts[i] = Math.floor(left / denoms[i]);
    left -= counts[i] * denoms[i];
  }
  if (left > 0) counts[0]++;
  return counts;
}

export function createBetSpot({ main, calm, chipSet }) {
  const spot = document.createElement("div");
  spot.id = "betspot";
  spot.innerHTML =
    '<i class="ring"></i><div class="pile"></div><b class="amount"></b>';
  main.append(spot);
  const pile = spot.querySelector(".pile"),
    label = spot.querySelector(".amount");
  let amount = 0,
    denoms = [1, 5, 25, 100],
    chain = Promise.resolve(),
    shownNumber = 0,
    counting = 0;
  const later = (fn) => (chain = chain.then(fn).catch(() => {}));
  const ms = (n) => (calm() ? 0 : n);

  // A pile element for `value`: columns sorted biggest on the left.
  function build(el, value, hideTop = -1) {
    const counts = breakdown(value, denoms);
    el.replaceChildren();
    for (let i = denoms.length - 1; i >= 0; i--) {
      if (!counts[i]) continue;
      const col = document.createElement("div");
      col.className = "col";
      col.dataset.i = i;
      const shown = Math.min(counts[i], 12);
      for (let k = 0; k < shown; k++) {
        const c = chipSide(chipSet(), i);
        c.style.bottom = "calc(" + k * CHIP_STEP + " * var(--cp))";
        c.style.zIndex = k;
        if (i === hideTop && k === shown - 1) c.style.visibility = "hidden";
        col.append(c);
      }
      col.style.height =
        "calc(" + (9 + (shown - 1) * CHIP_STEP) + " * var(--cp))";
      el.append(col);
    }
    return counts;
  }

  function count(to) {
    const from = shownNumber,
      id = ++counting,
      start = performance.now(),
      span = ms(320);
    const step = (now) => {
      if (id !== counting) return;
      const t = span ? Math.min(1, (now - start) / span) : 1;
      shownNumber = Math.round(from + (to - from) * (1 - (1 - t) ** 3));
      label.textContent = shownNumber ? fmt(shownNumber) : "";
      if (t < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
    label.animate([{ transform: "scale(1.35)" }, { transform: "scale(1)" }], {
      duration: ms(240),
      easing: "steps(4,end)",
    });
  }

  function pop(text, cls) {
    const p = document.createElement("span");
    p.className = "pop " + (cls || "");
    p.textContent = text;
    spot.append(p);
    const a = p.animate(
      [
        { transform: "translate(-50%, 0)", opacity: 1 },
        { transform: "translate(-50%, -260%)", opacity: 0 },
      ],
      { duration: ms(800) || 1, easing: "steps(10,end)" },
    );
    a.onfinish = () => p.remove();
  }

  // Where an element sits, in main's coordinates.
  function at(el) {
    const m = main.getBoundingClientRect(),
      r = el.getBoundingClientRect();
    return { x: r.left - m.left, y: r.top - m.top, w: r.width, h: r.height };
  }

  async function fly(canvas, from, to, duration) {
    const c = canvas;
    c.className = "flying";
    c.style.left = to.x + "px";
    c.style.top = to.y + "px";
    c.style.width = to.w + "px";
    main.append(c);
    const dx = from.x + from.w / 2 - (to.x + to.w / 2),
      dy = from.y + from.h / 2 - (to.y + to.h / 2);
    const a = c.animate(
      [
        { transform: "translate(" + dx + "px," + dy + "px) scale(1.4)" },
        {
          transform:
            "translate(" + dx / 2 + "px," + (dy / 2 - 40) + "px) scale(1.2)",
          offset: 0.5,
        },
        { transform: "translate(0,0) scale(1)" },
      ],
      { duration: ms(duration) || 1, easing: "steps(12,end)" },
    );
    await a.finished.catch(() => {});
    c.remove();
  }

  // Moves a whole pile (or the label) to another element and fades it.
  async function slide(el, target, duration, fade = true) {
    const from = at(el),
      to = at(target);
    const dx = to.x + to.w / 2 - (from.x + from.w / 2),
      dy = to.y + to.h / 2 - (from.y + from.h / 2);
    const a = el.animate(
      [
        { transform: "translate(0,0)", opacity: 1 },
        {
          transform: "translate(" + dx + "px," + dy + "px) scale(0.6)",
          opacity: fade ? 0 : 1,
        },
      ],
      {
        duration: ms(duration) || 1,
        easing: "steps(10,end)",
        fill: "forwards",
      },
    );
    await a.finished.catch(() => {});
  }

  return {
    // Shows `value` on the felt. `from` is the chip button just pressed and
    // `index` its colour: that chip flies onto the stack.
    set(value, { from, index, list } = {}) {
      // The button is redrawn right after the click, so measure it now.
      const start = from ? at(from) : null;
      return later(async () => {
        if (list) denoms = list;
        const before = amount;
        amount = value;
        spot.classList.toggle("empty", !value);
        if (start && value > before && index != null) {
          const counts = build(pile, value, index);
          let col = pile.querySelector('.col[data-i="' + index + '"]');
          if (!counts[index] || !col) {
            col = pile.querySelector(".col");
            col?.lastElementChild?.style.removeProperty("visibility");
          }
          const top = col?.lastElementChild;
          if (top) {
            const chip = chipSide(chipSet(), index);
            const target = at(top);
            const flight = fly(chip, start, target, 380);
            count(value);
            pop("+" + fmt(value - before));
            await flight;
            top.style.visibility = "";
            top.animate(
              [
                { transform: "translateY(calc(-2 * var(--cp)))" },
                { transform: "translateY(0)" },
              ],
              { duration: ms(140), easing: "steps(3,end)" },
            );
            return;
          }
        }
        if (
          value === before &&
          (value ? pile.childElementCount : !pile.childElementCount)
        )
          return;
        build(pile, value);
        if (value !== shownNumber) {
          if (value < before && before) pop("-" + fmt(before - value), "minus");
          else if (value > before && before) pop("+" + fmt(value - before));
          count(value);
        }
      });
    },

    // Plays out the end of a hand: `bet` was on the felt and `net` came back.
    settle(bet, net, { house, bank }) {
      return later(async () => {
        if (!bet) return;
        build(pile, bet);
        amount = bet;
        shownNumber = bet;
        label.textContent = fmt(bet);
        await sleep(ms(350));
        if (net > 0) {
          // The dealer pushes a matching stack over, then both go to the bank.
          const pay = document.createElement("div");
          pay.className = "pile pay";
          build(pay, net);
          spot.append(pay);
          const target = at(pay);
          const from = at(house);
          const a = pay.animate(
            [
              {
                transform:
                  "translate(" +
                  (from.x + from.w / 2 - target.x - target.w / 2) +
                  "px," +
                  (from.y + from.h / 2 - target.y - target.h / 2) +
                  "px)",
              },
              { transform: "translate(0,0)" },
            ],
            { duration: ms(520) || 1, easing: "steps(12,end)" },
          );
          sound.chip();
          count(bet + net);
          label.classList.add("won");
          pop("+" + fmt(net), "win");
          await a.finished.catch(() => {});
          sound.chip();
          await sleep(ms(650));
          await Promise.all([
            slide(pile, bank, 500),
            slide(pay, bank, 500),
            slide(label, bank, 500),
          ]);
          pay.remove();
        } else if (net < 0) {
          const lost = -net;
          if (lost < bet) {
            // Surrender and the like: half comes back to the bank first.
            build(pile, lost);
            count(lost);
          }
          label.classList.add("lost");
          pop("-" + fmt(lost), "minus");
          await sleep(ms(300));
          await Promise.all([
            slide(pile, house, 520),
            slide(label, house, 520),
          ]);
        } else {
          pop("Push", "push");
          await sleep(ms(400));
          await Promise.all([slide(pile, bank, 500), slide(label, bank, 500)]);
        }
        for (const el of [pile, label]) {
          el.getAnimations().forEach((a) => a.cancel());
        }
        label.classList.remove("won", "lost");
        pile.replaceChildren();
        label.textContent = "";
        amount = shownNumber = 0;
        spot.classList.add("empty");
      });
    },

    get amount() {
      return amount;
    },
    set onTake(fn) {
      pile.onclick = fn;
    },
    clear() {
      counting++;
      chain = Promise.resolve();
      amount = shownNumber = 0;
      pile.replaceChildren();
      label.textContent = "";
      spot.classList.add("empty");
    },
    hide(hidden) {
      spot.hidden = hidden;
    },
  };
}
