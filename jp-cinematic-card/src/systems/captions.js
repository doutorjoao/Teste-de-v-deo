// Legendas do filme: uma lista de "cues" com tempo de entrada e saída, desenhadas em canvas
// e compostas no último passe do pós-processamento. Serifada (Cormorant Garamond) para as
// frases, como nos títulos do site; Montserrat em caixa alta para os rótulos.
import * as THREE from 'three';
import '@fontsource/montserrat/400.css';
import '@fontsource/cormorant-garamond/500.css';
import '@fontsource/cormorant-garamond/500-italic.css';

const STYLES = {
  label: { font: (px) => `400 ${px}px Montserrat`, size: 0.027, tracking: 0.34, color: ['#E2C68E', '#C19A5B'], upper: true },
  serif: { font: (px) => `500 ${px}px "Cormorant Garamond"`, size: 0.066, tracking: 0, color: ['#F5F5F5', '#DADADA'] },
  serifGold: { font: (px) => `italic 500 ${px}px "Cormorant Garamond"`, size: 0.066, tracking: 0, color: ['#EBD3A0', '#C19A5B'] },
  url: { font: (px) => `400 ${px}px Montserrat`, size: 0.031, tracking: 0.05, color: ['#F5F5F5', '#E0E0E0'] },
  tiny: { font: (px) => `400 ${px}px Montserrat`, size: 0.0175, tracking: 0.3, color: ['#B4B4B4', '#A2A2A2'], upper: true },
};

const clamp01 = (x) => Math.min(1, Math.max(0, x));
const easeOut = (x) => 1 - Math.pow(1 - clamp01(x), 3);
const easeIn = (x) => Math.pow(clamp01(x), 2);

export async function createCaptions(width, height, cues) {
  const sample = cues.flatMap((c) => c.lines.map((l) => l.text)).join('');
  await Promise.all([
    document.fonts.load('400 40px Montserrat', sample),
    document.fonts.load('500 40px "Cormorant Garamond"', sample),
    document.fonts.load('italic 500 40px "Cormorant Garamond"', sample),
  ]);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.NoColorSpace;
  texture.premultiplyAlpha = true;
  texture.generateMipmaps = false;
  texture.minFilter = THREE.LinearFilter;

  let last = -1;
  return {
    texture,
    apply(t) {
      const key = Math.round(t * 240);
      if (key === last) return;
      last = key;
      ctx.clearRect(0, 0, width, height);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (const cue of cues) {
        if (t <= cue.t0 || t >= cue.t1) continue;
        const out = 1 - easeIn((t - (cue.t1 - 0.4)) / 0.4);
        let y = cue.y * height;
        cue.lines.forEach((line, i) => {
          const st = STYLES[line.style];
          const px = Math.round(width * st.size * (line.scale ?? 1));
          const e = easeOut((t - cue.t0 - i * 0.14) / 0.7);
          const lineY = y + px / 2 + (1 - e) * px * 0.35;
          y += px * (line.gap ?? 1.5);
          if (e <= 0) return;
          const text = st.upper ? line.text.toUpperCase() : line.text;
          const tracking = px * (st.tracking + (st.tracking ? (1 - e) * 0.18 : 0));
          ctx.font = st.font(px);
          ctx.letterSpacing = `${tracking}px`;
          const g = ctx.createLinearGradient(0, lineY - px / 2, 0, lineY + px / 2);
          g.addColorStop(0, st.color[0]);
          g.addColorStop(1, st.color[1]);
          ctx.globalAlpha = e * out;
          // Sombra suave: garante leitura sobre reflexos do cenário.
          ctx.shadowColor = 'rgba(0,0,0,0.85)';
          ctx.shadowBlur = px * 0.6;
          ctx.fillStyle = g;
          ctx.fillText(text, width / 2 + tracking / 2, lineY);
        });
      }
      ctx.globalAlpha = 1;
      ctx.shadowBlur = 0;
      texture.needsUpdate = true;
    },
  };
}
