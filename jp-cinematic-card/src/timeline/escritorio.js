// Roteiro do filme "Escritório virtual" (17 s): o cartão faz o convite, o site é a resposta.
//
//   01  0 – 3 s      O convite              "Já conhece o nosso escritório virtual?"
//   02  3 – 5.6 s    O contato direto       o cartão gira; verso com nome, contatos e QR Code
//   03  5.6 – 8.6 s  O escritório inteiro   o celular emerge da superfície com o site aceso
//   04  8.6 – 13.2 s Por dentro do site     golpes, teste rápido e triagem do caso
//   05  13.2 – 17 s  Assinatura             cartão + site, endereço, fade para preto
import { buildTimeline } from './core.js';

// Legendas. y = posição vertical (fração da altura). Os textos das cenas 04 são os títulos
// das próprias seções do site.
export const ESCRITORIO_CUES = [
  { t0: 0.55, t1: 3.2, y: 0.115, lines: [
    { text: 'Já conhece o nosso', style: 'serif' , gap: 1.12 },
    { text: 'escritório virtual?', style: 'serifGold', scale: 1.22 },
  ] },
  { t0: 3.55, t1: 5.75, y: 0.72, lines: [
    { text: 'No cartão', style: 'label', gap: 2.1 },
    { text: 'o contato direto.', style: 'serif' },
  ] },
  { t0: 6.5, t1: 8.75, y: 0.04, lines: [
    { text: 'No site', style: 'label', gap: 2.1 },
    { text: 'o escritório inteiro.', style: 'serifGold' },
  ] },
  { t0: 9.0, t1: 10.15, y: 0.04, lines: [
    { text: 'Golpes do momento', style: 'label', gap: 2.1 },
    { text: 'Conheça antes que cheguem até você.', style: 'serif', scale: 0.74 },
  ] },
  { t0: 10.4, t1: 11.55, y: 0.04, lines: [
    { text: 'Teste rápido', style: 'label', gap: 2.1 },
    { text: 'Isso é golpe? Faça o teste.', style: 'serif', scale: 0.86 },
  ] },
  { t0: 11.8, t1: 13.2, y: 0.04, lines: [
    { text: 'Triagem do caso', style: 'label', gap: 2.1 },
    { text: 'Organize seu relato em três passos.', style: 'serif', scale: 0.78 },
  ] },
  { t0: 13.9, t1: 17.2, y: 0.795, lines: [
    { text: 'Seu escritório virtual', style: 'serif', scale: 0.86, gap: 1.1 },
    { text: 'está a um toque.', style: 'serifGold', scale: 0.86, gap: 1.75 },
    { text: 'joaopedrogomesadvhacker.adv.br', style: 'url', gap: 2.3 },
    { text: 'João Pedro Gomes · Direito Digital · OAB/SE 17.295', style: 'tiny' },
  ] },
];

// Capa do vídeo (Reels): quadro da assinatura com a pergunta de abertura. Tudo o que importa
// fica na faixa central 4:5, que é o que aparece no grid do perfil.
export const ESCRITORIO_COVER = {
  t: 15.6,
  state: { camDist: 21, camTy: 0.3 },
  cues: [
    { t0: 0, t1: 99, y: 0.655, lines: [
      { text: 'Já conhece o nosso', style: 'serif', scale: 1.05, gap: 1.12 },
      { text: 'escritório virtual?', style: 'serifGold', scale: 1.38, gap: 1.75 },
      { text: 'João Pedro Gomes · Direito Digital', style: 'label', scale: 0.82 },
    ] },
  ],
};

export function createEscritorioTimeline() {
  return buildTimeline((key) => {
    // ── 01 · O convite (0 – 3s) ──────────────────────────────────────────────────
    // Do preto, o cartão dourado ganha luz enquanto a câmera se afasta.
    key('base', 0.15, 1.7, 0.45, 'reveal');
    key('envInt', 0.15, 1.9, 1.3, 'sine.out');
    key('keyInt', 0.3, 1.9, 0.5, 'sine.out');
    key('rimInt', 0.2, 1.8, 1.4, 'sine.out');
    key('topInt', 0.3, 1.9, 0.5);
    key('fillInt', 0.3, 1.9, 0.05);
    key('pool', 0.6, 2.4, 1, 'sine.inOut');
    key('reflect', 0.6, 2.4, 0.3, 'sine.inOut');
    key('backdrop', 0.6, 2.6, 1, 'sine.inOut');
    key('camDist', 0, 3.1, 16, 'glide');
    key('camAz', 0, 3.0, 0, 'sine.inOut');
    key('cardRy', 0, 2.7, 0, 'sine.out');
    key('fSweepInt', 0.3, 0.8, 0.55, 'sine.out');
    key('fSweep', 0.3, 2.5, 1.0, 'sine.inOut');
    key('fSweepInt', 2.0, 2.6, 0, 'sine.inOut');
    key('fPulseInt', 0.9, 1.3, 0.8, 'sine.out');
    key('fPulse', 0.9, 3.0, 1.7, 'none');
    key('fPulseInt', 2.5, 3.0, 0, 'sine.inOut');
    key('fGlow', 1.4, 2.1, 0.35, 'sine.inOut');
    key('fGlow', 2.1, 3.2, 0.05, 'sine.inOut');
    key('envRot', 0, 3.2, 60, 'sine.inOut');
    key('keyAz', 0, 3.2, 30, 'sine.inOut');
    key('float', 0.5, 2.5, 1, 'sine.inOut');

    // ── 02 · O contato direto (3 – 5.6s) ─────────────────────────────────────────
    key('cardRy', 2.9, 4.5, 180, 'glide');
    key('camDist', 3.1, 5.4, 15.2, 'sine.inOut');   // slow push-in no verso
    key('camAz', 3.0, 5.4, -4, 'sine.inOut');
    key('base', 3.4, 4.4, 0.6, 'sine.inOut');
    key('envRot', 3.2, 5.6, 200, 'sine.inOut');
    key('keyAz', 3.2, 5.6, -30, 'sine.inOut');
    key('bSweepInt', 4.2, 4.6, 0.28, 'sine.out');
    key('bSweep', 4.2, 5.7, 1.12, 'sine.inOut');
    key('bSweepInt', 5.2, 5.7, 0, 'sine.inOut');

    // ── 03 · O escritório inteiro (5.6 – 8.6s) ───────────────────────────────────
    // O cartão sobe e sai; o celular emerge da superfície polida e a tela acende.
    key('cardY', 5.45, 7.1, 6.6, 'glide');
    key('cardRy', 5.45, 7.1, 270, 'sine.in');
    key('cardZ', 5.45, 7.1, -1.2, 'sine.inOut');
    key('phone', 5.5, 5.55, 1, 'none');
    key('phoneY', 5.6, 7.5, 0.92, 'settle');
    key('phoneRy', 5.6, 7.7, 9, 'sine.out');
    key('screenOn', 6.5, 7.5, 1, 'sine.inOut');
    key('camDist', 5.4, 7.6, 17.6, 'glide');
    key('camAz', 5.4, 7.6, 0, 'sine.inOut');
    key('camTy', 5.4, 7.6, 1.02, 'sine.inOut');
    key('camEl', 5.4, 7.6, 4.5, 'sine.inOut');
    key('aperture', 5.4, 7.6, 0.22, 'sine.inOut');
    key('grow', 6.5, 8.1, 1, 'power2.out');          // os circuitos da marca abrem o espaço
    key('circRy', 6.5, 13.6, 8, 'sine.inOut');
    key('envRot', 5.6, 8.6, 290, 'sine.inOut');
    key('keyAz', 5.6, 8.6, 20, 'sine.inOut');
    key('keyInt', 5.6, 7.4, 0.3, 'sine.inOut');

    // ── 04 · Por dentro do site (8.6 – 13.2s) ────────────────────────────────────
    // Três gestos de rolagem: golpes, teste rápido, triagem.
    key('scroll', 8.62, 9.02, 1, 'power3.inOut');
    key('scroll', 10.02, 10.42, 2, 'power3.inOut');
    key('scroll', 11.42, 11.82, 3, 'power3.inOut');
    key('phoneRy', 7.7, 10.6, -9, 'sine.inOut');
    key('phoneRy', 10.6, 13.3, 7, 'sine.inOut');
    key('phoneRx', 7.6, 10.4, 2.5, 'sine.inOut');
    key('camDist', 7.6, 13.2, 16.3, 'sine.inOut');
    key('envRot', 8.6, 13.4, 430, 'sine.inOut');
    key('keyAz', 8.6, 13.2, -25, 'sine.inOut');

    // ── 05 · Assinatura (13.2 – 17s) ─────────────────────────────────────────────
    // O site volta ao início e recua; o cartão retorna à frente. Endereço e fade.
    key('scroll', 13.15, 13.75, 0, 'power3.inOut');
    key('grow', 13.0, 13.9, 0, 'power2.inOut');
    key('phoneScale', 13.2, 14.6, 0.7, 'glide');
    key('phoneY', 13.2, 14.6, 2.05, 'glide');
    key('phoneZ', 13.2, 14.6, -1.0, 'glide');
    key('phoneRy', 13.3, 14.7, -11, 'glide');
    key('phoneRx', 13.2, 14.6, 0, 'glide');
    key('cardZ', 13.0, 13.1, 0.3, 'none');
    key('cardY', 13.15, 14.6, 0.42, 'settle');
    key('cardRy', 13.15, 14.6, 366, 'settle');
    key('cardRx', 13.15, 14.6, -3, 'sine.inOut');
    key('base', 13.2, 14.4, 0.5, 'sine.inOut');
    key('fGlow', 13.9, 14.8, 0.4, 'sine.inOut');
    key('camTy', 13.2, 14.6, 0.78, 'glide');
    key('camDist', 13.2, 14.6, 18.4, 'glide');
    key('aperture', 13.2, 14.6, 0.12, 'sine.inOut');
    key('camEl', 13.2, 14.6, 3.5, 'glide');
    key('reflect', 13.4, 14.6, 0.14, 'sine.inOut');
    key('envRot', 13.4, 17, 510, 'sine.out');
    key('keyAz', 13.2, 14.8, 0, 'sine.inOut');
    key('keyInt', 13.2, 14.4, 0.45, 'sine.inOut');
    key('fade', 16.35, 16.96, 0, 'sine.inOut');
  }, {
    // Estado inicial: cartão já dourado, levemente de lado, câmera próxima.
    gold: 1, cardY: 1.25, cardRy: -28, camTx: 0, camTy: 1.25, camDist: 8.6, camAz: 12, camEl: 2, camRoll: 0,
    aperture: 0.16, envRot: -40, keyAz: -30, phoneY: -3.45, phoneRy: -20, circY: 1.3, circZ: -1.3, circInt: 0.5, circRy: -8,
  });
}
