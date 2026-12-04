// Captura as telas do site (versão celular) usadas no filme "Escritório virtual" e as
// empilha numa única textura: public/textures/site_strip.jpg
//
//   node scripts/capture-site.mjs
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { launchBrowser } from './lib/browser.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const URL_SITE = 'https://joaopedrogomesadvhacker.adv.br/';
// Seções mostradas, na ordem em que o filme rola a página.
export const SECTIONS = ['#inicio', '#golpes', '#teste', '#triagem'];
const VIEW = { width: 390, height: 844 };
const DPR = 2;

const browser = await launchBrowser();
const page = await browser.newPage({ viewport: VIEW, deviceScaleFactor: DPR, isMobile: true, hasTouch: true });
await page.goto(URL_SITE, { waitUntil: 'load', timeout: 60_000 });
await page.waitForTimeout(2500);
const shots = [];
for (const sel of SECTIONS) {
  await page.evaluate((sel) => {
    const el = document.querySelector(sel);
    const header = document.querySelector('.site-header');
    const top = sel === '#inicio' ? 0 : el.getBoundingClientRect().top + scrollY - (header?.offsetHeight ?? 0) + 8;
    scrollTo({ top, behavior: 'instant' });
  }, sel);
  await page.waitForTimeout(1800); // animações de entrada da seção
  shots.push(await page.screenshot({ type: 'png' }));
  console.log('capturado', sel);
}
await browser.close();

const w = VIEW.width * DPR, h = VIEW.height * DPR;
await sharp({ create: { width: w, height: h * shots.length, channels: 3, background: '#000' } })
  .composite(shots.map((input, i) => ({ input, left: 0, top: i * h })))
  .jpeg({ quality: 93, chromaSubsampling: '4:4:4' })
  .toFile(path.join(root, 'public/textures/site_strip.jpg'));
console.log(`site_strip.jpg: ${w}x${h * shots.length} (${shots.length} telas)`);
