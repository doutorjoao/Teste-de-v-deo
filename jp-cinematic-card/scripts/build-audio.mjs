// Sound design sintetizado (sem samples externos): grave atmosférico, pulsos eletrônicos,
// texturas metálicas, whooshes, impacto na revelação do monograma e assinatura final.
// Gera public/audio/jp-sound.wav ou jp-escritorio.wav (48 kHz, estéreo):  node scripts/build-audio.mjs [cartao|escritorio].
import { writeFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const FILMS = { cartao: { dur: 15, file: 'jp-sound.wav' }, escritorio: { dur: 17, file: 'jp-escritorio.wav' } };
const FILM = process.argv[2] ?? 'cartao';
if (!FILMS[FILM]) throw new Error('Filme desconhecido: ' + FILM);
const SR = 48000;
const DUR = FILMS[FILM].dur;
const N = SR * DUR;
const L = new Float32Array(N);
const R = new Float32Array(N);
const TAU = Math.PI * 2;

let seed = 20261204;
const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296 * 2 - 1; };
const clamp01 = (x) => Math.min(1, Math.max(0, x));
const smooth = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };

function add(t0, dur, pan, fn) {
  const i0 = Math.max(0, Math.floor(t0 * SR));
  const i1 = Math.min(N, Math.floor((t0 + dur) * SR));
  const gl = Math.cos((pan + 1) * Math.PI / 4), gr = Math.sin((pan + 1) * Math.PI / 4);
  for (let i = i0; i < i1; i++) {
    const v = fn((i - i0) / SR, (i - i0) / (i1 - i0));
    L[i] += v * gl;
    R[i] += v * gr;
  }
}

// Ruído filtrado (passa-banda de estado variável) com frequência central animada.
function whoosh(t0, dur, pan, f0, f1, q, gain, shape = (x) => Math.sin(Math.PI * x) ** 2) {
  let low = 0, band = 0;
  add(t0, dur, pan, (t, x) => {
    const f = f0 * Math.pow(f1 / f0, x);
    const k = 2 * Math.sin(Math.PI * Math.min(0.24, f / SR));
    const n = rnd();
    low += k * band;
    const high = n - low - q * band;
    band += k * high;
    return band * gain * shape(x);
  });
}

const blip = (t0, f, pan, gain, decay = 0.05) =>
  add(t0, decay * 6, pan, (t) => Math.sin(TAU * f * t) * Math.exp(-t / decay) * gain * Math.min(1, t * 900));

// Timbre metálico: parciais inarmônicos com decaimentos diferentes.
function metal(t0, f, pan, gain, len = 2.4) {
  const partials = [[1, 1, 1], [2.76, 0.5, 0.6], [5.4, 0.28, 0.35], [8.93, 0.14, 0.2]];
  add(t0, len, pan, (t) => {
    let v = 0;
    for (const [m, a, d] of partials) v += Math.sin(TAU * f * m * t) * a * Math.exp(-t / (len * 0.28 * d));
    return v * gain * Math.min(1, t * 400);
  });
}

const sub = (t0, f0, f1, gain, len) =>
  add(t0, len, 0, (t) => { const f = f1 + (f0 - f1) * Math.exp(-t * 9); return Math.sin(TAU * (f1 * t + (f0 - f1) * (1 - Math.exp(-t * 9)) / 9)) * Math.exp(-t / (len * 0.3)) * gain * Math.min(1, t * 300) * (f > 0 ? 1 : 0); });

const SCORES = {
  cartao() {
// ── Atmosfera grave contínua ───────────────────────────────────────────────────
add(0, DUR, 0, (t) => {
  const env = smooth(0, 2.5, t) * 0.5 + smooth(2.4, 2.7, t) * 0.5;
  const out = 1 - smooth(13.9, 14.9, t);
  const swell = 0.75 + 0.25 * Math.sin(TAU * 0.11 * t);
  return (Math.sin(TAU * 36.7 * t) * 0.16 + Math.sin(TAU * 55 * t + 0.4) * 0.09 + Math.sin(TAU * 73.4 * t) * 0.035) * env * out * swell;
});
// Pad discreto (quinta aberta) a partir do hero shot.
for (const [f, pan, g] of [[146.8, -0.4, 0.022], [220, 0.4, 0.016], [293.7, 0, 0.01]]) {
  add(4.6, 10.3, pan, (t, x) => Math.sin(TAU * f * t + Math.sin(TAU * 0.2 * t) * 0.6) * g * smooth(0, 0.18, x) * (1 - smooth(0.88, 1, x)));
}

// ── Cena 01: linha de luz + pulsos ─────────────────────────────────────────────
whoosh(0.1, 3.0, -0.3, 900, 5200, 0.5, 0.05);
[1.0, 1.36, 1.7, 2.0, 2.26, 2.44].forEach((t, i) => blip(t, 1480 + i * 120, i % 2 ? 0.5 : -0.5, 0.035 + i * 0.006, 0.035));

// ── Cena 02: impacto na revelação do monograma + colorização ───────────────────
sub(2.5, 92, 38, 0.6, 2.2);
whoosh(2.5, 0.5, 0, 300, 3000, 0.9, 0.12, (x) => Math.exp(-x * 7));
metal(2.5, 392, 0, 0.05, 3.0);
// O dourado se espalha: acorde agudo que abre e brilha.
for (const [f, pan, d] of [[1174.7, -0.5, 0], [1568, 0.5, 0.18], [1760, -0.2, 0.36], [2349.3, 0.3, 0.55]]) {
  add(2.78 + d, 2.4, pan, (t, x) => Math.sin(TAU * f * t) * (0.6 + 0.4 * Math.sin(TAU * 5.5 * t + f)) * 0.014 * smooth(0, 0.25, x) * (1 - smooth(0.4, 1, x)));
}
[3.05, 3.5, 3.95].forEach((t, i) => blip(t, 1760, i % 2 ? -0.4 : 0.4, 0.02, 0.03));
whoosh(4.0, 1.9, 0.2, 2600, 260, 0.6, 0.07);

// ── Cena 03: movimento orbital ─────────────────────────────────────────────────
whoosh(5.6, 2.6, -0.5, 220, 520, 0.5, 0.045);
metal(6.0, 587.3, 0.3, 0.012, 2.6);

// ── Cena 04: rotação + expansão e recolhimento dos circuitos ───────────────────
whoosh(7.9, 1.8, 0.4, 300, 2400, 0.6, 0.085);
for (let i = 0; i < 11; i++) blip(8.25 + 1.1 * (1 - Math.pow(1 - i / 11, 1.6)), 880 * Math.pow(2, [0, 7, 12, 19, 24][i % 5] / 12) * (i > 5 ? 1 : 0.5), (i % 3) - 1, 0.022, 0.045);
sub(8.3, 70, 44, 0.22, 1.4);
for (let i = 0; i < 7; i++) blip(9.65 + i * 0.11, 2637 * Math.pow(2, -i * 2 / 12), i % 2 ? 0.6 : -0.6, 0.015, 0.03);
whoosh(9.6, 1.0, -0.3, 2400, 320, 0.6, 0.05);

// ── Cena 05: identidade profissional ───────────────────────────────────────────
sub(10.5, 64, 41, 0.3, 1.8);
metal(10.55, 293.7, 0, 0.03, 2.8);
metal(11.5, 440, 0.35, 0.012, 2.2);
whoosh(10.7, 1.9, 0, 1800, 4200, 0.4, 0.022);

// ── Cena 06: assinatura sonora ────────────────────────────────────────────────
whoosh(12.4, 1.5, -0.2, 320, 1900, 0.6, 0.07);
sub(13.45, 80, 36.7, 0.5, 1.6);
metal(13.45, 587.3, -0.25, 0.05, 1.6);
metal(13.75, 880, 0.25, 0.042, 1.3);

  },

  escritorio() {
// Atmosfera grave contínua + pad.
add(0, DUR, 0, (t) => {
  const env = smooth(0, 1.8, t) * (1 - smooth(DUR - 1.1, DUR - 0.1, t));
  const swell = 0.75 + 0.25 * Math.sin(TAU * 0.11 * t);
  return (Math.sin(TAU * 36.7 * t) * 0.15 + Math.sin(TAU * 55 * t + 0.4) * 0.085 + Math.sin(TAU * 73.4 * t) * 0.03) * env * swell;
});
for (const [f, pan, g] of [[146.8, -0.4, 0.02], [220, 0.4, 0.015], [293.7, 0, 0.009]]) {
  add(1.0, DUR - 1.4, pan, (t, x) => Math.sin(TAU * f * t + Math.sin(TAU * 0.2 * t) * 0.6) * g * smooth(0, 0.15, x) * (1 - smooth(0.9, 1, x)));
}
// 01 · O convite: luz varre o cartão, a pergunta entra.
whoosh(0.2, 2.6, -0.3, 900, 4800, 0.5, 0.045);
metal(0.6, 293.7, 0, 0.035, 3.0);
[1.0, 1.4, 1.8, 2.15].forEach((t, i) => blip(t, 1480 + i * 140, i % 2 ? 0.5 : -0.5, 0.022, 0.035));
// 02 · O contato direto: giro até o verso.
whoosh(2.8, 1.8, 0.3, 300, 2200, 0.6, 0.075);
sub(4.45, 66, 41, 0.26, 1.6);
metal(4.5, 440, 0.2, 0.018, 2.2);
// 03 · O escritório inteiro: o celular emerge e a tela acende.
whoosh(5.4, 2.2, 0, 180, 1600, 0.6, 0.09);
sub(5.6, 48, 36.7, 0.3, 2.4);
for (let i = 0; i < 9; i++) blip(6.55 + 1.2 * (1 - Math.pow(1 - i / 9, 1.6)), 880 * Math.pow(2, [0, 7, 12, 19, 24][i % 5] / 12) * (i > 4 ? 1 : 0.5), (i % 3) - 1, 0.02, 0.045);
sub(7.4, 86, 38, 0.5, 2.0);
metal(7.4, 587.3, 0, 0.045, 2.6);
// 04 · Por dentro do site: três gestos de rolagem, uma nota por seção.
[[8.62, 659.3], [10.02, 784], [11.42, 880]].forEach(([t, f], i) => {
  whoosh(t, 0.42, i % 2 ? 0.3 : -0.3, 2600, 700, 0.7, 0.06);
  blip(t + 0.4, 1320, i % 2 ? 0.4 : -0.4, 0.02, 0.03);
  metal(t + 0.42, f, i % 2 ? -0.3 : 0.3, 0.02, 1.8);
});
// 05 · Assinatura.
whoosh(13.05, 1.5, -0.2, 320, 1900, 0.6, 0.07);
for (let i = 0; i < 6; i++) blip(13.1 + i * 0.1, 2637 * Math.pow(2, -i * 2 / 12), i % 2 ? 0.6 : -0.6, 0.013, 0.03);
sub(14.55, 80, 36.7, 0.5, 1.8);
metal(14.55, 587.3, -0.25, 0.05, 1.8);
metal(14.85, 880, 0.25, 0.042, 1.5);
  },
};
SCORES[FILM]();

// ── Reverberação curta (combs + all-pass) e master ────────────────────────────
function reverb(x, delays, fb, mix) {
  const out = new Float32Array(N);
  for (const d of delays) {
    const buf = new Float32Array(d); let p = 0, lp = 0;
    for (let i = 0; i < N; i++) {
      const y = buf[p];
      lp = y * 0.6 + lp * 0.4;
      buf[p] = x[i] + lp * fb;
      p = (p + 1) % d;
      out[i] += y / delays.length;
    }
  }
  for (let i = 0; i < N; i++) x[i] += out[i] * mix;
}
reverb(L, [1687, 2053, 2311, 2671], 0.8, 0.5);
reverb(R, [1733, 1999, 2389, 2707], 0.8, 0.5);

let peak = 0;
for (let i = 0; i < N; i++) peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i]));
const g = 0.89 / peak;
const pcm = Buffer.alloc(44 + N * 4);
pcm.write('RIFF', 0); pcm.writeUInt32LE(36 + N * 4, 4); pcm.write('WAVEfmt ', 8); pcm.writeUInt32LE(16, 16);
pcm.writeUInt16LE(1, 20); pcm.writeUInt16LE(2, 22); pcm.writeUInt32LE(SR, 24); pcm.writeUInt32LE(SR * 4, 28);
pcm.writeUInt16LE(4, 32); pcm.writeUInt16LE(16, 34); pcm.write('data', 36); pcm.writeUInt32LE(N * 4, 40);
for (let i = 0; i < N; i++) {
  const t = i / SR;
  const fade = Math.min(1, t / 0.02) * (1 - smooth(DUR - 0.55, DUR - 0.03, t));
  pcm.writeInt16LE(Math.round(Math.tanh(L[i] * g * 1.15) / Math.tanh(1.15) * 32000 * fade), 44 + i * 4);
  pcm.writeInt16LE(Math.round(Math.tanh(R[i] * g * 1.15) / Math.tanh(1.15) * 32000 * fade), 46 + i * 4);
}
const dir = path.join(root, 'public/audio');
mkdirSync(dir, { recursive: true });
writeFileSync(path.join(dir, FILMS[FILM].file), pcm);
console.log('áudio gerado: public/audio/' + FILMS[FILM].file);
