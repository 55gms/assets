// Short impacts: a noisy attack, then two resonances decaying at different
// rates. Bake once so the break can play several contacts without synthesis.
const voices = {
  // gain, fundamental, upper partial, decay (seconds), attack noise
  hover: [0.12, 1460, 3490, 0.006, 0.58],
  press: [0.2, 850, 2270, 0.011, 0.68],
  cue: [0.66, 390, 1880, 0.023, 0.95],
  ball: [0.55, 1150, 3290, 0.014, 0.68],
  rail: [0.45, 160, 441, 0.031, 0.34],
  pocket: [0.54, 119, 312, 0.047, 0.59],
  // A coin dropped on the counter, a bell for a room opening, a chirp.
  buy: [0.36, 1320, 2650, 0.05, 0.25],
  unlock: [0.4, 660, 1650, 0.08, 0.12],
  emote: [0.26, 940, 1880, 0.02, 0.3],
};

function sample(ctx, kind) {
  const [, base, overtone, decay, noise] = voices[kind];
  const buffer = ctx.createBuffer(
    1,
    Math.ceil(ctx.sampleRate * (decay * 7 + 0.1)),
    ctx.sampleRate,
  );
  const data = buffer.getChannelData(0);
  function hit(delay, pitch, level) {
    const offset = Math.round(ctx.sampleRate * delay);
    for (let i = offset; i < data.length; i++) {
      const t = (i - offset) / ctx.sampleRate;
      const phase = t * 2 * Math.PI * pitch;
      const ring = Math.exp(-t / decay);
      data[i] +=
        level *
        (0.65 * Math.sin(phase * base) * ring +
          0.49 * Math.sin(phase * overtone) * ring * ring +
          noise * (Math.random() * 2 - 1) * Math.exp(-t / 0.002));
    }
  }
  hit(0, 1, 1);
  if (kind === "pocket") {
    hit(0.046, 1.48, 0.68);
    hit(0.098, 0.8, 0.36);
  }
  if (kind === "press") hit(0.027, 1.35, 0.48);
  if (kind === "buy") hit(0.075, 1.5, 0.75);
  if (kind === "unlock") {
    hit(0.11, 1.26, 0.8);
    hit(0.22, 1.5, 0.9);
  }
  if (kind === "emote") hit(0.05, 1.19, 0.55);
  // Keep the loudest random transient below the mix headroom.
  let peak = 1;
  for (const value of data) peak = Math.max(peak, Math.abs(value));
  for (let i = 0; i < data.length; i++) data[i] /= peak;
  return buffer;
}

let ctx,
  master,
  muted = false;
const samples = new Map();
const last = new Map();

function unlock() {
  if (muted || !window.AudioContext) return;
  if (!ctx) {
    ctx = new window.AudioContext();
    master = ctx.createGain();
    master.connect(ctx.destination);
  }
  if (ctx.state === "suspended") ctx.resume().catch(() => {});
}

export function sound(kind, strength = 1, x = 500) {
  if (muted || ctx?.state !== "running") return;
  const t = ctx.currentTime;
  if (kind === "pocket") strength = Math.max(strength, 0.65);
  if (strength < 0.035) return;
  const interval = kind === "hover" ? 0.042 : kind === "pocket" ? 0 : 0.009;
  if (t - (last.get(kind) ?? -1) < interval) return;
  last.set(kind, t);
  if (!samples.has(kind)) samples.set(kind, sample(ctx, kind));
  const source = ctx.createBufferSource();
  source.buffer = samples.get(kind);
  source.playbackRate.value =
    0.94 + Math.random() * 0.055 + 0.09 * Math.min(1, strength);
  const gain = ctx.createGain();
  gain.gain.value = voices[kind][0] * Math.sqrt(Math.min(1, strength));
  source.connect(gain);
  if (x !== 500 && ctx.createStereoPanner) {
    const stereo = ctx.createStereoPanner();
    stereo.pan.value = (x - 500) / 1000;
    gain.connect(stereo).connect(master);
  } else gain.connect(master);
  source.start();
}

export function setupSound() {
  // Browsers may block audio until a gesture. Never queue muted hover clicks.
  window.addEventListener("pointerdown", unlock, true);
  window.addEventListener("keydown", unlock, true);
  const toggles = document.querySelectorAll(".sound");
  for (const button of toggles) {
    button.addEventListener("click", () => {
      muted = !muted;
      for (const toggle of toggles)
        toggle.setAttribute("aria-pressed", String(!muted));
      if (!muted) unlock();
      if (master) master.gain.value = muted ? 0 : 1;
    });
  }
  for (const control of document.querySelectorAll("button,input")) {
    control.addEventListener("pointerenter", (e) => {
      if (e.pointerType === "touch" || control.disabled) return;
      if (!ctx) unlock();
      sound("hover");
    });
    control.addEventListener("focus", () => {
      if (control.matches(":focus-visible")) sound("hover");
    });
    if (control.id !== "shoot")
      control.addEventListener("click", () => sound("press"));
  }
}
