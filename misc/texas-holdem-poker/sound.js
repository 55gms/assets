let audio;
let muted = false;
try {
  muted = localStorage.getItem("poker-muted") === "1";
} catch {}

// Browsers only allow sound after a click or key press.
export function unlock() {
  if (!window.AudioContext) return;
  audio ??= new AudioContext();
  if (audio.state === "suspended") audio.resume();
}

export const isMuted = () => muted;

export function toggleMuted() {
  muted = !muted;
  try {
    localStorage.setItem("poker-muted", muted ? "1" : "0");
  } catch {}
}

const ready = () => !muted && audio?.state === "running";

function tone(hz, at, length, level) {
  const start = audio.currentTime + at;
  const osc = audio.createOscillator();
  const gain = audio.createGain();
  osc.frequency.value = hz;
  osc.type = "triangle";
  gain.gain.setValueAtTime(level, start);
  gain.gain.exponentialRampToValueAtTime(0.001, start + length);
  osc.connect(gain).connect(audio.destination);
  osc.start(start);
  osc.stop(start + length);
}

function hiss(at, length, hz, level) {
  const start = audio.currentTime + at;
  const buffer = audio.createBuffer(
    1,
    Math.ceil(audio.sampleRate * length),
    audio.sampleRate,
  );
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++)
    data[i] = (Math.random() * 2 - 1) * (1 - i / data.length) ** 2;
  const source = audio.createBufferSource();
  const filter = audio.createBiquadFilter();
  const gain = audio.createGain();
  source.buffer = buffer;
  filter.type = "bandpass";
  filter.frequency.value = hz;
  gain.gain.value = level;
  source.connect(filter).connect(gain).connect(audio.destination);
  source.start(start);
}

export const sounds = {
  cards(count) {
    if (!ready()) return;
    for (let i = 0; i < count; i++) hiss(i * 0.1, 0.09, 2600, 0.5);
  },
  chips() {
    if (!ready()) return;
    for (let i = 0; i < 3; i++) tone(2300 + i * 370, i * 0.035, 0.06, 0.05);
  },
  knock() {
    if (!ready()) return;
    hiss(0, 0.05, 240, 1);
    hiss(0.11, 0.05, 240, 1);
  },
  turn() {
    if (!ready()) return;
    tone(660, 0, 0.16, 0.12);
    tone(880, 0.11, 0.22, 0.12);
  },
  win() {
    if (!ready()) return;
    [523, 659, 784, 1047].forEach((hz, i) => tone(hz, i * 0.09, 0.3, 0.12));
  },
};
