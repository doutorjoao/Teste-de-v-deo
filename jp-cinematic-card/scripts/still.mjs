// Renderiza quadros avulsos para revisão:  node scripts/still.mjs 0.5 2.7 6 --samples 8 [--film escritorio]
import { createServer } from 'vite';
import { launchBrowser, openFilm } from './lib/browser.mjs';
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
const opt = (name, def) => { const i = args.indexOf('--' + name); return i >= 0 ? args.splice(i, 2)[1] : def; };
const samples = Number(opt('samples', 8));
const outDir = opt('out', 'output/stills');
const film = opt('film', 'cartao');
const times = args.map(Number);
mkdirSync(outDir, { recursive: true });

const server = await createServer({ server: { port: 5199, strictPort: false }, logLevel: 'error' });
await server.listen();
const url = server.resolvedUrls.local[0];
const browser = await launchBrowser();
const page = await openFilm(browser, url, film);
for (const t of times) {
  const t0 = Date.now();
  const data = await page.evaluate(([t, s]) => { window.__film.renderFrame(Math.round(t * 60), s); return window.__film.png(); }, [t, samples]);
  const file = path.join(outDir, `t${t.toFixed(2).padStart(5, '0')}.png`);
  writeFileSync(file, Buffer.from(data.split(',')[1], 'base64'));
  console.log(file, `${Date.now() - t0}ms`);
}
await browser.close();
await server.close();
