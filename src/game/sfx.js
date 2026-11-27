// Basit WebAudio sentez sesleri (ses dosyası yok). Ses kapalıysa (getSetting('sound')) hiç çalmaz.
// AudioContext ilk kullanıcı dokunuşunda unlockAudio() ile açılır; öncesinde sessizce geçilir.
import { getSetting } from '../meta/save.js';

let ctx = null;
let master = null;
let noiseBuf = null;

export function unlockAudio() {
  try {
    if (!ctx) {
      const C = window.AudioContext || window.webkitAudioContext;
      if (!C) return;
      ctx = new C();
      master = ctx.createGain();
      master.gain.value = 0.22;
      master.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  } catch { /* sessiz */ }
}

function tone(f, f2, d, type = 'square', v = 0.5, delay = 0) {
  const t = ctx.currentTime + delay;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
  g.gain.setValueAtTime(v, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + d);
  o.connect(g); g.connect(master);
  o.start(t); o.stop(t + d + 0.02);
}

function noise(d, v = 0.4, delay = 0) {
  if (!noiseBuf) {
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 0.4, ctx.sampleRate);
    const a = noiseBuf.getChannelData(0);
    for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1;
  }
  const t = ctx.currentTime + delay;
  const s = ctx.createBufferSource();
  const g = ctx.createGain();
  s.buffer = noiseBuf;
  g.gain.setValueAtTime(v, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + d);
  s.connect(g); g.connect(master);
  s.start(t); s.stop(t + d + 0.02);
}

const SES = {
  jump: () => tone(260, 520, 0.11, 'square', 0.25),
  djump: () => tone(380, 760, 0.1, 'square', 0.22),
  coin: () => { tone(988, null, 0.06, 'square', 0.22); tone(1319, null, 0.12, 'square', 0.22, 0.06); },
  gem: () => { tone(784, null, 0.07, 'triangle', 0.4); tone(1047, null, 0.07, 'triangle', 0.4, 0.07); tone(1568, null, 0.18, 'triangle', 0.4, 0.14); },
  heart: () => { tone(523, null, 0.08, 'triangle', 0.4); tone(784, null, 0.16, 'triangle', 0.4, 0.08); },
  hit: () => { tone(200, 60, 0.12, 'square', 0.3); noise(0.08, 0.25); },
  stomp: () => { tone(180, 90, 0.1, 'square', 0.35); },
  hurt: () => { tone(220, 70, 0.25, 'sawtooth', 0.3); },
  shoot: () => { tone(900, 300, 0.07, 'square', 0.15); },
  button: () => { tone(440, null, 0.05, 'square', 0.25); tone(660, null, 0.08, 'square', 0.25, 0.05); },
  spring: () => tone(200, 900, 0.18, 'triangle', 0.4),
  break: () => noise(0.15, 0.4),
  checkpoint: () => { tone(523, null, 0.08, 'square', 0.2); tone(659, null, 0.08, 'square', 0.2, 0.08); tone(784, null, 0.14, 'square', 0.2, 0.16); },
  door: () => tone(150, 110, 0.15, 'square', 0.2),
  win: () => { [523, 659, 784, 1047].forEach((f, i) => tone(f, null, 0.14, 'square', 0.22, i * 0.1)); },
  lose: () => { [392, 330, 262, 196].forEach((f, i) => tone(f, null, 0.16, 'triangle', 0.35, i * 0.12)); },
  fall: () => tone(500, 120, 0.35, 'triangle', 0.35),
};

export function sfx(name) {
  try {
    if (!ctx || !getSetting('sound')) return;
    const f = SES[name];
    if (f) f();
  } catch { /* sessiz */ }
}
