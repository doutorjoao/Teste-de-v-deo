// Extrai as duas faces do PDF original e gera os mapas PBR independentes de cada face.
//
//   reference/cartao-jp.pdf  ->  public/textures/{front,back}_{albedo,orm,normal}.*
//
// albedo : a arte original, sem redesenho (apenas reamostrada em Lanczos para 2x)
// orm    : R = relevo (height) | G = roughness | B = metallic   (convenção do three.js)
// normal : normal map tangente derivado do relevo + microtextura da própria arte
//
// Requer `pdftoppm` (poppler) no PATH.
import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const pdf = path.join(root, 'reference/cartao-jp.pdf');
const out = path.join(root, 'public/textures');
mkdirSync(out, { recursive: true });

// Resolução nativa das imagens embutidas no PDF (pdfimages -list): 1559 x 1009.
const NATIVE_W = 1559;
const NATIVE_H = 1009;
const SCALE = 2;
const W = NATIVE_W * SCALE;
const H = NATIVE_H * SCALE;

// Área do QR Code no verso (uv, origem no canto superior esquerdo). É tinta branca sobre o
// cartão, não metal: fica fora da máscara metálica e do relevo para nunca ganhar reflexo.
export const QR_RECT = { x0: 0.755, y0: 0.54, x1: 0.94, y1: 0.815 };

const tmp = mkdtempSync(path.join(tmpdir(), 'jp-tex-'));
execFileSync('pdftoppm', ['-scale-to-x', String(NATIVE_W), '-scale-to-y', String(NATIVE_H), '-png', pdf, path.join(tmp, 'p')]);

const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

async function grey(img, blur) {
  let s = img.clone().greyscale();
  if (blur) s = s.blur(blur);
  const { data } = await s.raw().toBuffer({ resolveWithObject: true });
  return data;
}

async function build(page, name, qr) {
  const src = sharp(path.join(tmp, `p-${page}.png`)).removeAlpha();
  const up = sharp(await src.clone().resize(W, H, { kernel: 'lanczos3' }).png().toBuffer());

  await up.clone().jpeg({ quality: 94, chromaSubsampling: '4:4:4' }).toFile(path.join(out, `${name}_albedo.jpg`));

  const lum = await grey(up);          // luminância com toda a microtextura
  const lumSoft = await grey(up, 1.6); // sem o grão: separa metal de fundo
  const lumWide = await grey(up, 7);   // forma geral do relevo

  const n = W * H;
  const orm = Buffer.alloc(n * 3);
  const height = new Float32Array(n);
  let metalPx = 0;
  for (let i = 0; i < n; i++) {
    const x = (i % W) / W;
    const y = Math.floor(i / W) / H;
    const inQr = qr && x > qr.x0 && x < qr.x1 && y > qr.y0 && y < qr.y1;
    const l = lum[i] / 255;
    const ls = lumSoft[i] / 255;
    let metal = inQr ? 0 : smooth(0.27, 0.43, ls);
    metalPx += metal;
    // Grão do papel/fibra: alta frequência da própria arte.
    const grain = l - lumWide[i] / 255;
    // Metal polido com micro-riscos; fundo fosco com variação natural.
    const rough = inQr ? 0.9 : (1 - metal) * (0.74 - grain * 0.9) + metal * (0.36 - grain * 0.55);
    // Relevo: o prateado fica levemente em alto-relevo + grão fino.
    const h = inQr ? 0.2 : metal * 0.55 + grain * 0.55 + 0.2;
    height[i] = h;
    orm[i * 3] = Math.round(255 * Math.min(1, Math.max(0, h)));
    orm[i * 3 + 1] = Math.round(255 * Math.min(1, Math.max(0.08, rough)));
    orm[i * 3 + 2] = Math.round(255 * metal);
  }
  await sharp(orm, { raw: { width: W, height: H, channels: 3 } }).png({ compressionLevel: 9 }).toFile(path.join(out, `${name}_orm.png`));

  // Normal map (Sobel sobre o relevo). Convenção OpenGL: +Y para cima.
  const nrm = Buffer.alloc(n * 3);
  const at = (x, y) => height[Math.min(H - 1, Math.max(0, y)) * W + Math.min(W - 1, Math.max(0, x))];
  const strength = 2.2;
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const dx = (at(x + 1, y - 1) + 2 * at(x + 1, y) + at(x + 1, y + 1)) - (at(x - 1, y - 1) + 2 * at(x - 1, y) + at(x - 1, y + 1));
      const dy = (at(x - 1, y + 1) + 2 * at(x, y + 1) + at(x + 1, y + 1)) - (at(x - 1, y - 1) + 2 * at(x, y - 1) + at(x + 1, y - 1));
      const nx = -dx * strength;
      const ny = dy * strength; // imagem cresce para baixo, tangente V para cima
      const inv = 1 / Math.hypot(nx, ny, 1);
      const i = (y * W + x) * 3;
      nrm[i] = Math.round((nx * inv * 0.5 + 0.5) * 255);
      nrm[i + 1] = Math.round((ny * inv * 0.5 + 0.5) * 255);
      nrm[i + 2] = Math.round((inv * 0.5 + 0.5) * 255);
    }
  }
  await sharp(nrm, { raw: { width: W, height: H, channels: 3 } }).jpeg({ quality: 92, chromaSubsampling: '4:4:4' }).toFile(path.join(out, `${name}_normal.jpg`));

  console.log(`${name}: ${W}x${H}  metal=${((100 * metalPx) / n).toFixed(1)}%`);
}

await build(1, 'front', null);
await build(2, 'back', QR_RECT);
rmSync(tmp, { recursive: true, force: true });
