let ctx;
export let enabled = localStorage.getItem("rail.sound") !== "off";
export function unlock() {
  if (!window.AudioContext) return;
  ctx ??= new AudioContext();
  ctx.resume();
}
export function toggle() {
  enabled = !enabled;
  localStorage.setItem("rail.sound", enabled ? "on" : "off");
  if (!enabled) ctx?.suspend();
}
function note(freq, end, duration, delay = 0, volume = 0.07, type = "sine") {
  if (!ctx || !enabled) return;
  const start = ctx.currentTime + delay,
    osc = ctx.createOscillator(),
    gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  osc.frequency.exponentialRampToValueAtTime(end, start + duration);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.linearRampToValueAtTime(volume, start + 0.009);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  osc.connect(gain).connect(ctx.destination);
  osc.start(start);
  osc.stop(start + duration);
}
export function click() {
  note(784, 784, 0.06, 0, 0.03, "square");
  note(1046, 1046, 0.09, 0.045, 0.02, "square");
}
export function deal() {
  if (!ctx || !enabled) return;
  const src = ctx.createBufferSource(),
    noise = ctx.createBuffer(
      1,
      Math.floor(ctx.sampleRate * 0.14),
      ctx.sampleRate,
    );
  const data = noise.getChannelData(0);
  for (let i = 0; i < data.length; i++)
    data[i] =
      (Math.random() - 0.5) * 0.16 * Math.sin((Math.PI * i) / data.length) ** 3;
  src.buffer = noise;
  const filter = ctx.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.value = 2300 + Math.random() * 800;
  src.connect(filter).connect(ctx.destination);
  src.start();
  note(230, 68, 0.12, 0.09);
}
export function whistle() {
  for (const f of [392, 493, 587]) {
    note(f * 0.92, f, 0.68, 0, 0.045, "triangle");
    note(f, f * 0.93, 0.4, 0.45, 0.035);
  }
}
export function chime(net) {
  const tones =
    net > 0 ? [523, 659, 784, 1046] : net < 0 ? [294, 220, 147] : [440, 440];
  tones.forEach((f, i) => {
    note(f, f, 0.4, i * 0.11, 0.045, "triangle");
    note(2.01 * f, 2 * f, 0.25, i * 0.11, 0.012, "square");
  });
}
// A short burst of filtered noise: a punch, a stamp, a coin drop.
function thud(freq, duration, volume = 0.12, delay = 0) {
  if (!ctx || !enabled) return;
  const length = Math.floor(ctx.sampleRate * duration),
    buffer = ctx.createBuffer(1, length, ctx.sampleRate),
    data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++)
    data[i] = (Math.random() - 0.5) * volume * (1 - i / length) ** 2;
  const src = ctx.createBufferSource(),
    filter = ctx.createBiquadFilter();
  src.buffer = buffer;
  filter.type = "bandpass";
  filter.frequency.value = freq;
  src.connect(filter).connect(ctx.destination);
  src.start(ctx.currentTime + delay);
}
// The kiosk's till: a drawer and two bells.
export function buy() {
  thud(900, 0.08, 0.5);
  note(1318, 1318, 0.18, 0.05, 0.035, "square");
  note(1760, 1760, 0.3, 0.12, 0.03, "triangle");
}
// A new stop on the line: the ticket punch, then a two-tone horn.
export function unlockStop() {
  thud(2600, 0.05, 0.6);
  for (const [f, d] of [
    [311, 0.12],
    [392, 0.12],
    [311, 0.62],
    [392, 0.62],
  ])
    note(f, f * 0.99, 0.42, d, 0.04, "sawtooth");
  note(784, 784, 0.6, 1.08, 0.03, "triangle");
}
// A stamp in the book: a thud and a little rising bell.
export function stamp() {
  thud(260, 0.12, 0.9);
  [880, 1108, 1318].forEach((f, i) =>
    note(f, f, 0.28, 0.12 + i * 0.07, 0.03, "triangle"),
  );
}
// A speech bubble popping up over a seat.
export function emote() {
  note(660, 990, 0.09, 0, 0.035, "square");
  note(990, 1320, 0.07, 0.07, 0.02, "square");
}
// The last seconds of someone's turn.
export function tick() {
  note(1568, 1568, 0.03, 0, 0.02, "square");
}
// Chips pushed onto the line.
export function chip() {
  thud(3200, 0.04, 0.35);
  thud(2400, 0.04, 0.25, 0.05);
}
