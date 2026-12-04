// Gera a capa do vídeo "Escritório virtual" (1080x1920, PNG e JPG) em output/.
import { createServer } from 'vite';
import { writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { launchBrowser, openFilm } from './lib/browser.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const server = await createServer({ root, server: { port: 5210, strictPort: false }, logLevel: 'error' });
await server.listen();
const browser = await launchBrowser();
const page = await openFilm(browser, server.resolvedUrls.local[0], 'escritorio', '&cover=1');
const data = await page.evaluate(() => { window.__film.renderCover(32); return window.__film.png(); });
await browser.close();
await server.close();
const png = Buffer.from(data.slice(data.indexOf(',') + 1), 'base64');
const out = path.join(root, 'output/capa-escritorio-virtual');
writeFileSync(out + '.png', png);
await sharp(png).jpeg({ quality: 95, chromaSubsampling: '4:4:4' }).toFile(out + '.jpg');
console.log('→', out + '.png', '/', out + '.jpg');
