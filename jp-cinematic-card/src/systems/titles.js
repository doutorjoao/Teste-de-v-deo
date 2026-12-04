// Assinatura final. Tipografia desenhada em canvas (Montserrat, a mesma família geométrica
// de espaçamento amplo usada no cartão) e composta no último passe do pós-processamento.
import * as THREE from 'three';
import '@fontsource/montserrat/300.css';
import '@fontsource/montserrat/400.css';

const LINES = ['DIREITO DIGITAL', 'CRIMES CIBERNÉTICOS'];

export async function createTitles(width, height) {
  await Promise.all([document.fonts.load('300 40px Montserrat', LINES.join('')), document.fonts.load('400 40px Montserrat', LINES.join(''))]);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.NoColorSpace;
  texture.premultiplyAlpha = true;
  texture.generateMipmaps = false;
  texture.minFilter = THREE.LinearFilter;

  let last = '';
  const size = Math.round(width * 0.034);
  const ease = (x) => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3);

  return {
    texture,
    // p: progresso de entrada 0..1 (cada linha entra com um pequeno atraso)
    apply(p, gold = 0) {
      const key = p.toFixed(4) + (gold > 0.5);
      if (key === last) return;
      last = key;
      ctx.clearRect(0, 0, width, height);
      if (p <= 0) { texture.needsUpdate = true; return; }
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      LINES.forEach((text, i) => {
        const e = ease(p * 1.35 - i * 0.35);
        if (e <= 0) return;
        const tracking = size * (0.46 + (1 - e) * 0.22);
        ctx.font = `${i === 0 ? 400 : 300} ${size}px Montserrat`;
        ctx.letterSpacing = `${tracking}px`;
        const y = height * 0.8 + i * size * 2.1 + (1 - e) * size * 0.45;
        const g = ctx.createLinearGradient(0, y - size / 2, 0, y + size / 2);
        g.addColorStop(0, gold > 0.5 ? '#EBD3A0' : '#F5F5F5');
        g.addColorStop(1, gold > 0.5 ? '#C19A5B' : '#C0C0C0');
        ctx.globalAlpha = e;
        ctx.fillStyle = g;
        // letterSpacing também entra depois da última letra: compensa para centralizar.
        ctx.fillText(text, width / 2 + tracking / 2, y);
      });
      ctx.globalAlpha = 1;
      texture.needsUpdate = true;
    },
  };
}
