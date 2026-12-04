// Render offline determinístico: cada quadro é desenhado no Chromium headless (WebGL) e
// salvo em PNG; o ffmpeg monta o MP4 (H.264, 1080x1920, 60 fps) com e sem trilha sonora.
//
//   node scripts/render.mjs [--film cartao|escritorio] [--samples 16] [--workers 4] [--from 0] [--to 900] [--no-encode]
//
// Quadros já renderizados são reaproveitados (apague output/frames-<filme> para refazer).
import { createServer } from 'vite';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { launchBrowser, openFilm } from './lib/browser.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const opt = (name, def) => { const i = args.indexOf('--' + name); return i >= 0 ? args[i + 1] : def; };
const FPS = 60;
const FILMS = { cartao: { frames: 900, file: 'jp-cinematic-card', audio: 'jp-sound.wav' }, escritorio: { frames: 1020, file: 'jp-escritorio-virtual', audio: 'jp-escritorio.wav' } };
const filmId = opt('film', 'cartao');
const film = FILMS[filmId];
if (!film) throw new Error('Filme desconhecido: ' + filmId);
const TOTAL = film.frames;
const samples = Number(opt('samples', 16));
const workers = Number(opt('workers', 4));
const from = Number(opt('from', 0));
const to = Number(opt('to', TOTAL));
const framesDir = path.resolve(root, opt('frames', 'output/frames-' + filmId));
const outDir = path.join(root, 'output');
mkdirSync(framesDir, { recursive: true });

const file = (i) => path.join(framesDir, `f${String(i).padStart(4, '0')}.png`);
const queue = [];
for (let i = from; i < to; i++) if (!existsSync(file(i))) queue.push(i);
console.log(`${queue.length} quadros a renderizar · ${samples} amostras · ${workers} processos`);

if (queue.length) {
  const server = await createServer({ root, server: { port: 5200, strictPort: false }, logLevel: 'error' });
  await server.listen();
  const url = server.resolvedUrls.local[0];
  const t0 = Date.now();
  let done = 0;
  await Promise.all(Array.from({ length: Math.min(workers, queue.length) }, async () => {
    const browser = await launchBrowser();
    const page = await openFilm(browser, url, filmId);
    for (let i = queue.shift(); i !== undefined; i = queue.shift()) {
      const data = await page.evaluate(([i, s]) => { window.__film.renderFrame(i, s); return window.__film.png(); }, [i, samples]);
      writeFileSync(file(i), Buffer.from(data.slice(data.indexOf(',') + 1), 'base64'));
      done++;
      if (done % 10 === 0) {
        const el = (Date.now() - t0) / 1000;
        console.log(`${done} quadros · ${(el / done).toFixed(2)} s/quadro · faltam ~${Math.round((queue.length * el) / done / 60)} min`);
      }
    }
    await browser.close();
  }));
  await server.close();
}

if (!args.includes('--no-encode') && from === 0 && to === TOTAL) {
  const video = ['-framerate', String(FPS), '-i', path.join(framesDir, 'f%04d.png')];
  const x264 = ['-c:v', 'libx264', '-preset', 'slow', '-crf', '14', '-pix_fmt', 'yuv420p', '-profile:v', 'high',
    '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-movflags', '+faststart', '-r', String(FPS)];
  const run = (a) => { const r = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', ...a], { stdio: 'inherit' }); if (r.status) process.exit(r.status); };
  const silent = path.join(outDir, film.file + '-sem-som.mp4');
  run([...video, ...x264, '-an', silent]);
  console.log('→', silent);
  const wav = path.join(root, 'public/audio/' + film.audio);
  if (existsSync(wav)) {
    const full = path.join(outDir, film.file + '.mp4');
    run(['-i', silent, '-i', wav, '-c:v', 'copy', '-c:a', 'aac', '-b:a', '256k', '-shortest', '-movflags', '+faststart', full]);
    console.log('→', full);
  }
}
