// A guest's solo table, dealt in this browser by the same rules file the
// multiplayer server uses. It speaks the server's protocol: it takes `bet`
// and `act` messages and sends back `state` messages shaped like the
// server's, so the page draws both the same way.
import { Round, Shoe, stopById } from "./table.js";

const sleep = (ms) => new Promise((done) => setTimeout(done, ms));

// `seat` is how the guest looks ({ name, avatar, back, title }), `chips`
// their bank. `saveChips(n)` stores the bank and returns any stops it
// opened. `hold()` resolves once the page is not paused; `quick()` says
// whether to skip the pacing (reduced motion).
export function playLocal({ stop, seat, chips, saveChips, hold, quick }, on) {
  const s = stopById(stop);
  const shoe = new Shoe(s.decks, Math.random);
  let bank = chips,
    round = null,
    bet = 0,
    stopped = false,
    busy = false;

  const state = () => ({
    t: "state",
    code: null,
    mode: "solo",
    stop: s.id,
    phase: round ? round.phase : "betting",
    deadline: null,
    you: 0,
    seats: [{ ...seat, account: false, stack: bank, bet, out: false }],
    round: round ? round.view() : null,
    options: round?.phase === "play" ? round.options(bank) : null,
    race: null,
  });
  const emit = () => {
    if (!stopped) on(state());
  };
  async function wait(ms) {
    await sleep(quick() ? 60 : ms);
    await hold();
  }

  async function deal(amount) {
    busy = true;
    if (shoe.due) {
      shoe.shuffle();
      on({ t: "shuffle" });
    }
    bank -= amount;
    bet = amount;
    saveChips(bank);
    round = new Round(s, shoe, [{ id: 0, bet: amount }]);
    round.deal();
    emit();
    await wait(4 * 350 + 150);
    if (stopped) return;
    if (round.phase === "play") {
      busy = false;
      return;
    }
    await finish();
  }

  async function finish() {
    busy = true;
    // The hole card turns, then the dealer draws one card at a time.
    await wait(650);
    while (!stopped && round.dealerStep()) {
      emit();
      await wait(450);
    }
    if (stopped) return;
    const [result] = round.settle();
    bank += result.paid;
    emit();
    const newStops = saveChips(bank);
    on({ t: "you", chips: bank, newStops, achievements: [] });
    await wait(700);
    if (stopped) return;
    round = null;
    bet = 0;
    busy = false;
    emit();
  }

  async function act(action, serial) {
    if (busy || !round || round.phase !== "play") return;
    if (serial !== undefined && serial !== round.serial) return;
    const cost = round.act(0, action, bank);
    if (cost < 0) return;
    bank -= cost;
    bet += cost;
    if (cost) saveChips(bank);
    emit();
    if (round.phase !== "play") {
      busy = true;
      await wait(350);
      if (!stopped) await finish();
    }
  }

  emit();
  return {
    send(m) {
      if (stopped) return;
      if (m.t === "bet" && !round && !busy) {
        const amount = Math.floor(m.amount);
        if (amount >= s.min && amount <= s.max && amount <= bank) deal(amount);
      } else if (m.t === "act") act(m.a, m.serial);
    },
    // A reboard tops the bank up between rounds.
    setChips(n) {
      if (round) return;
      bank = n;
      emit();
    },
    close() {
      stopped = true;
    },
  };
}
