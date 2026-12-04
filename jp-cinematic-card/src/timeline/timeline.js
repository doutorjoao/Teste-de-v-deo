// Roteiro do filme "Cartão de visitas" (15 s, seis cenas).
import { buildTimeline } from './core.js';

export function createTimeline() {
  return buildTimeline((key) => {
  // ── CENA 01 · A origem da identidade (0 – 2.5s) ───────────────────────────────
  // Preto absoluto. Uma linha de luz percorre a superfície em macro; a câmera desliza.
  key('fSweepInt', 0.15, 0.7, 1, 'sine.out');
  key('fSweep', 0.15, 3.3, 0.74, 'sine.inOut');
  key('fSweepInt', 2.3, 3.3, 0, 'sine.inOut');
  key('camTx', 0, 3.3, 0, 'sine.inOut');
  key('camDist', 0, 2.3, 3.9, 'sine.inOut');
  key('camAz', 0, 4.3, 9, 'sine.inOut');
  key('camEl', 0, 2.6, 3, 'sine.inOut');
  key('camRoll', 0, 3.2, 0, 'sine.inOut');
  key('envInt', 0.5, 2.5, 0.3, 'sine.in');
  key('base', 0.8, 2.5, 0.05, 'sine.in');
  key('rimInt', 0.6, 2.4, 0.5, 'sine.inOut');
  // Pulsos discretos nos circuitos conduzem o olhar para o centro.
  key('fPulseInt', 1.0, 1.4, 1, 'sine.out');
  key('fPulse', 1.0, 4.4, 2.5, 'none');
  key('fPulseInt', 3.9, 4.5, 0, 'sine.inOut');

  // ── CENA 02 · Revelação do monograma (2.5 – 5s) ──────────────────────────────
  key('camDist', 2.3, 3.6, 6.3, 'glide');
  key('camTy', 2.3, 3.4, 0.107, 'sine.inOut');
  key('fGlow', 2.5, 2.72, 0.9, 'reveal');      // impacto
  key('fGlow', 2.72, 3.9, 0.15, 'sine.out');
  key('base', 2.5, 3.2, 0.4, 'reveal');
  // Colorização: o dourado nasce no monograma e se espalha pelos circuitos e pelo cartão.
  key('gold', 2.75, 4.9, 1, 'sine.inOut');
  key('envInt', 2.5, 3.3, 1, 'reveal');
  key('envInt', 4.6, 6.2, 1.5, 'sine.inOut');
  key('keyInt', 2.5, 3.4, 0.5, 'reveal');
  key('topInt', 2.6, 3.6, 0.5);
  key('fillInt', 2.6, 3.6, 0.05);
  // A luz de estúdio percorre o símbolo.
  key('envRot', 0, 5, 40, 'sine.inOut');
  key('keyAz', 2.5, 5.2, 40, 'sine.inOut');
  key('aperture', 2.4, 3.6, 0.16, 'sine.inOut');
  // A câmera se afasta e revela o cartão inteiro.
  key('camDist', 3.95, 6.3, 17, 'glide');
  key('aperture', 4.0, 6.2, 0.3, 'sine.inOut');
  key('fGlow', 4.2, 5.4, 0.08, 'sine.inOut');

  // ── CENA 03 · Hero shot tridimensional (5 – 8s) ──────────────────────────────
  key('cardY', 4.7, 8.0, 1.0, 'sine.inOut');
  key('float', 4.8, 6.5, 1, 'sine.inOut');
  key('camTy', 4.2, 6.4, -0.3, 'sine.inOut');
  key('camAz', 4.3, 7.8, -40, 'sine.inOut');
  key('camEl', 4.3, 6.8, 12, 'sine.inOut');
  key('cardRy', 5.0, 10.3, 180, 'heroTurn');
  key('cardRx', 5.0, 7.0, -4, 'sine.inOut');
  key('reflect', 4.2, 5.8, 0.34, 'sine.inOut');
  key('pool', 4.2, 6.0, 1, 'sine.inOut');
  key('backdrop', 4.4, 6.5, 1, 'sine.inOut');
  key('rimInt', 4.4, 6.0, 1.6, 'sine.inOut');
  key('base', 4.4, 6.0, 0.5, 'sine.inOut');
  key('envRot', 5, 8.2, 150, 'sine.inOut');
  key('keyAz', 5.2, 8.2, -35, 'sine.inOut');

  // ── CENA 04 · Do físico ao digital (8 – 10.5s) ───────────────────────────────
  key('camAz', 7.8, 9.8, 0, 'sine.inOut');
  key('aperture', 7.6, 8.6, 0.2, 'sine.inOut');
  key('camEl', 7.6, 10.4, 2.5, 'sine.inOut');
  key('camDist', 7.8, 10.3, 19.5, 'sine.inOut');
  key('camTy', 7.8, 10.3, -0.05, 'sine.inOut');
  key('cardRx', 7.8, 10.2, 0, 'sine.inOut');
  key('grow', 8.2, 9.45, 1, 'power2.out');     // os circuitos se expandem pelo espaço…
  key('circRy', 8.2, 10.5, 9, 'sine.inOut');
  key('grow', 9.6, 10.5, 0, 'power2.inOut');   // …e se recolhem
  key('envRot', 8.2, 10.6, 330, 'sine.inOut');
  key('keyAz', 8.2, 10.6, -55, 'sine.inOut');

  // ── CENA 05 · Identidade profissional (10.5 – 13s) ───────────────────────────
  key('camDist', 10.3, 12.7, 16.5, 'sine.inOut'); // slow push-in
  key('camAz', 10.3, 12.7, 4.5, 'sine.inOut');
  key('focusOff', 9.3, 9.9, -1.2, 'sine.inOut');  // rack focus: o verso entra em foco
  key('focusOff', 10.2, 11.0, 0, 'sine.inOut');
  key('aperture', 10.2, 12.4, 0.26, 'sine.inOut');
  key('keyAz', 10.6, 12.8, 30, 'sine.inOut');     // a key revela o nome e depois o QR
  key('envRot', 10.6, 12.8, 400, 'sine.inOut');
  key('bSweepInt', 10.6, 11.0, 0.3, 'sine.out');
  key('bSweep', 10.6, 12.5, 1.12, 'sine.inOut');
  key('bSweepInt', 12.0, 12.6, 0, 'sine.inOut');
  key('bPulseInt', 10.5, 10.8, 0.6, 'sine.out');
  key('bPulse', 10.5, 12.4, 1.6, 'none');
  key('bPulseInt', 11.9, 12.4, 0, 'sine.inOut');
  key('base', 10.4, 11.2, 0.62, 'sine.inOut');

  // ── CENA 06 · Assinatura cinematográfica (13 – 15s) ──────────────────────────
  key('card2', 12.45, 12.5, 1, 'none');
  key('cardRy', 12.5, 13.85, 360, 'glide');       // retorna à frente
  key('cardY', 12.5, 14.0, 2.3, 'glide');
  key('card2Y', 12.6, 14.0, 0.22, 'glide');
  key('card2Z', 12.6, 14.0, -0.75, 'glide');
  key('card2Rx', 12.6, 14.0, -5, 'glide');
  key('camDist', 12.5, 14.2, 25.5, 'glide');
  key('camTy', 12.5, 14.2, -1.25, 'glide');
  key('camAz', 12.5, 14.2, 0, 'glide');
  key('camEl', 12.5, 14.2, 4, 'glide');
  key('aperture', 12.5, 14.0, 0.2, 'sine.inOut');
  key('keyAz', 12.8, 14.2, 0, 'sine.inOut');
  key('envRot', 12.8, 15, 470, 'sine.out');
  // A luz ambiente cai; o monograma permanece.
  key('envInt', 13.5, 14.5, 0.3, 'sine.inOut');
  key('keyInt', 13.5, 14.5, 0.3, 'sine.inOut');
  key('reflect', 13.2, 14.3, 0.16, 'sine.inOut');
  key('rimInt', 13.5, 14.5, 0.7, 'sine.inOut');
  key('base', 13.5, 14.5, 0.3, 'sine.inOut');
  key('base2', 13.5, 14.5, 0.22, 'sine.inOut');
  key('backdrop', 13.5, 14.5, 0.3, 'sine.inOut');
  key('fGlow', 13.4, 14.3, 0.55, 'sine.inOut');
  key('title', 13.35, 14.25, 1, 'none');
  key('fade', 14.4, 14.96, 0, 'sine.inOut');

  });
}
