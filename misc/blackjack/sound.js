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
