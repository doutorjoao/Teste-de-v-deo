// Chromium headless com WebGL (GPU quando houver; SwiftShader como alternativa por software).
import { createRequire } from 'node:module';
import { existsSync } from 'node:fs';

const require = createRequire(import.meta.url);

export async function launchBrowser() {
  let chromium;
  try { ({ chromium } = require('playwright')); }
  catch { throw new Error('Playwright não encontrado. Instale com: npm i -D playwright && npx playwright install chromium'); }
  const bundled = '/opt/pw-browsers/chromium';
  const executablePath = process.env.CHROME_PATH || (existsSync(bundled) ? bundled : undefined);
  return chromium.launch({
    executablePath,
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-gpu-vsync', '--enable-webgl'],
  });
}

export async function openFilm(browser, url, film = 'cartao', extra = '') {
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') console.log(`[browser ${m.type()}]`, m.text()); });
  page.on('requestfailed', (r) => console.log('[request failed]', r.url()));
  page.on('response', (r) => { if (r.status() >= 400) console.log('[http ' + r.status() + ']', r.url()); });
  page.on('pageerror', (e) => console.log('[browser exception]', e.message));
  await page.goto(url + (url.includes('?') ? '&' : '?') + 'render=1&film=' + film + extra);
  await page.waitForFunction(() => window.__film?.ready === true, null, { timeout: 120_000 });
  return page;
}
