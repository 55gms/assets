// Cue-relative coordinates, independent of the table's screen orientation.
export function setupSpin(onChange) {
  const button = document.getElementById("spin");
  const picker = document.getElementById("picker");
  const pad = document.getElementById("tip");
  const readout = document.getElementById("contact");
  let value;

  function set({ side = 0, top = 0 } = {}) {
    const length = Math.max(1, Math.hypot(side, top));
    value = { side: side / length, top: top / length };
    const words = [];
    for (const [amount, positive, negative] of [
      [value.top, "top", "back"],
      [value.side, "right", "left"],
    ]) {
      const pct = Math.round(Math.abs(amount) * 100);
      if (pct) words.push(pct + "% " + (amount > 0 ? positive : negative));
    }
    readout.textContent = words.join(" · ") || "Center ball";
    button.setAttribute("aria-label", "Cue spin: " + readout.textContent);
    for (const el of [pad, button]) {
      el.style.setProperty("--tip-x", 50 + value.side * 40 + "%");
      el.style.setProperty("--tip-y", 50 - value.top * 40 + "%");
    }
  }
  function change(side, top) {
    if (Math.hypot(side, top) < 0.06) set();
    else set({ side, top });
    onChange();
  }
  function move(e) {
    const rect = pad.getBoundingClientRect();
    change(
      ((e.clientX - rect.left) / rect.width - 0.5) / 0.4,
      (0.5 - (e.clientY - rect.top) / rect.height) / 0.4,
    );
  }
  button.onclick = () => {
    picker.showModal();
    pad.focus();
  };
  pad.onpointerdown = (e) => {
    if (e.button !== 0 || !e.isPrimary) return;
    pad.setPointerCapture(e.pointerId);
    move(e);
  };
  pad.onpointermove = (e) => {
    if (pad.hasPointerCapture(e.pointerId)) move(e);
  };
  pad.onkeydown = (e) => {
    if (e.key === "Home") return change(0, 0);
    if (!e.key.startsWith("Arrow")) return;
    e.preventDefault();
    const dx = Number(e.key === "ArrowRight") - Number(e.key === "ArrowLeft");
    const dy = Number(e.key === "ArrowUp") - Number(e.key === "ArrowDown");
    change(value.side + dx * 0.1, value.top + dy * 0.1);
  };
  document.getElementById("center").onclick = () => change(0, 0);
  picker.onclose = () => {
    if (!button.disabled)
      document.getElementById("table").focus({ preventScroll: true });
  };
  set();
  return {
    set,
    get value() {
      return value;
    },
  };
}
