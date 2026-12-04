// Tiny WebAudio synth: scan pings, sample chimes, page fanfare, deny buzz.
// No audio files, no network — every sound is oscillators created on demand.
let ctx = null;

export function ensureAudio() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); }
    catch (err) { ctx = null; }
  }
  if (ctx && ctx.state === "suspended") ctx.resume();
  return ctx;
}

const TONES = {
  blip: [[660, 0.07, "sine"]],
  scan: [[520, 0.12, "sine"], [780, 0.16, "sine"], [1040, 0.22, "triangle"]],
  sample: [[740, 0.1, "triangle"], [990, 0.16, "triangle"]],
  page: [[523, 0.14, "triangle"], [659, 0.14, "triangle"], [784, 0.2, "triangle"], [1046, 0.34, "sine"]],
  land: [[220, 0.2, "sine"], [164, 0.3, "sine"]],
  launch: [[164, 0.16, "sawtooth"], [330, 0.24, "sawtooth"]],
  dock: [[440, 0.12, "sine"], [554, 0.2, "sine"]],
  deny: [[150, 0.16, "square"]],
};

export function playTone(name) {
  const audio = ensureAudio();
  if (!audio) return;
  const notes = TONES[name] || TONES.blip;
  let at = audio.currentTime;
  for (const [freq, dur, type] of notes) {
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, at);
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(0.12, at + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    osc.connect(gain).connect(audio.destination);
    osc.start(at);
    osc.stop(at + dur + 0.03);
    at += dur * 0.82;
  }
}
