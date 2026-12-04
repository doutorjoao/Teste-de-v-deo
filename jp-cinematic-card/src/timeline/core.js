// Núcleo das timelines (GSAP). Tudo o que se move no filme é um canal de `state`;
// a timeline fica pausada e é posicionada por tempo absoluto, então o quadro N é sempre
// idêntico, independentemente da velocidade do dispositivo.
import gsap from 'gsap';
import { CustomEase } from 'gsap/CustomEase';
import { FILM } from '../config.js';

gsap.registerPlugin(CustomEase);

// Curvas próprias: nada de easing linear genérico.
CustomEase.create('glide', 'M0,0 C0.38,0 0.22,1 1,1');           // partida e chegada longas
CustomEase.create('reveal', 'M0,0 C0.16,0.6 0.2,1 1,1');          // abre rápido, pousa devagar
CustomEase.create('settle', 'M0,0 C0.3,0 0.1,1 1,1');
// Rotação contínua das cenas 3 e 4: gira devagar no hero shot e acelera até o verso.
CustomEase.create('heroTurn', 'M0,0 C0.3,0 0.45,0.085 0.566,0.145 0.7,0.215 0.74,1 1,1');

export const initialState = {
  // cartão principal
  cardY: 0, cardRy: 0, cardRx: 0, cardRz: 0, float: 0,
  // segunda instância (cena 6)
  card2: 0, card2Y: 1, card2Z: -0.06, card2Rx: 0,
  // câmera
  camTx: -1.04, camTy: 0.13, camDist: 3.3, camAz: -34, camEl: 7, camRoll: -2.5,
  focusOff: 0, aperture: 0.1,
  // luz
  envInt: 0, envRot: -60, keyInt: 0, keyAz: -60, rimInt: 0, topInt: 0, fillInt: 0,
  base: 0, base2: 0.5, reflect: 0, pool: 0, backdrop: 0,
  // efeitos sobre a arte (frente / verso)
  fSweep: 0.04, fSweepInt: 0, fPulse: -0.2, fPulseInt: 0, fGlow: 0,
  bSweep: -0.1, bSweepInt: 0, bPulse: -0.2, bPulseInt: 0,
  cardX: 0, cardZ: 0,
  // extensão digital
  grow: 0, circInt: 1, circRy: -10, circY: 1, circZ: 0,
  // celular com o site (filme "Escritório virtual")
  phone: 0, phoneX: 0, phoneY: 0.92, phoneZ: 0, phoneRy: 0, phoneRx: 0, phoneScale: 1, scroll: 0, screenOn: 0,
  // finalização
  title: 0, fade: 1, exposure: 1,
  // colorização prata → dourado (0 = preto e branco, 1 = dourado)
  gold: 0,
};

// Monta uma timeline: `define(key)` declara os keyframes; `overrides` muda o estado inicial.
export function buildTimeline(define, overrides = {}) {
  const start = { ...initialState, ...overrides };
  const state = { ...start };
  const tl = gsap.timeline({ paused: true, defaults: { ease: 'glide' } });
  const last = { ...start };

  // Um keyframe: leva `prop` do valor anterior até `value` entre t0 e t1.
  const key = (prop, t0, t1, value, ease) => {
    tl.fromTo(state, { [prop]: last[prop] }, { [prop]: value, duration: t1 - t0, ease: ease ?? 'glide', immediateRender: false }, t0);
    last[prop] = value;
  };
  define(key);
  tl.set({}, {}, FILM.duration);

  return {
    state,
    seek(t) {
      tl.time(Math.min(FILM.duration, Math.max(0, t)), false);
      return state;
    },
  };
}
