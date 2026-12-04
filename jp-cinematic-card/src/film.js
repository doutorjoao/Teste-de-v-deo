// Monta o filme: cena, sistemas e a função determinística renderAt(t).
import * as THREE from 'three';
import { FILM } from './config.js';
import { loadCardTextures, GOLD } from './systems/materials.js';
import { createCard } from './systems/card.js';
import { createLighting } from './systems/lighting.js';
import { createStage } from './systems/stage.js';
import { createCamera } from './systems/camera.js';
import { createCircuits } from './systems/circuits.js';
import { createPost } from './systems/post.js';
import { createTitles } from './systems/titles.js';
import { createTimeline } from './timeline/timeline.js';
import { createEscritorioTimeline, ESCRITORIO_CUES, ESCRITORIO_COVER } from './timeline/escritorio.js';
import { createPhone } from './systems/phone.js';
import { createCaptions } from './systems/captions.js';

const DEG = Math.PI / 180;
const EDGE_SILVER = new THREE.Color(0x4a4a4a);
const EDGE_GOLD = new THREE.Color(0x5a4526);

export async function createFilm(canvas) {
  const { width, height } = FILM;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  renderer.setSize(width, height, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x000000);

  const office = FILM.id === 'escritorio';
  // ?cover: monta a capa (legendas e enquadramento próprios) em vez do filme.
  const cover = office && new URLSearchParams(location.search).has('cover') ? ESCRITORIO_COVER : null;
  const [textures, titles, phone] = await Promise.all([
    loadCardTextures(renderer),
    office ? createCaptions(width, height, cover ? cover.cues : ESCRITORIO_CUES) : createTitles(width, height),
    office ? createPhone(renderer) : null,
  ]);
  if (phone) scene.add(phone.group);

  const card = createCard(textures);
  const card2 = createCard(textures);
  scene.add(card.group, card2.group);

  const lighting = createLighting(renderer, scene);
  const stage = createStage(scene, { width, height });
  const rig = createCamera(width / height);
  const circuits = createCircuits(scene);
  const post = createPost(renderer, width, height);
  post.final.tTitle.value = titles.texture;
  const timeline = office ? createEscritorioTimeline() : createTimeline();

  // Aplica o estado da timeline no instante t a todos os sistemas.
  function apply(t) {
    const s = timeline.seek(t);
    if (cover) Object.assign(s, cover.state);
    const bob = s.float * Math.sin(t * 1.45) * 0.035;
    const y = s.cardY + bob;
    card.group.position.set(s.cardX, y, s.cardZ);
    card.group.rotation.set(s.cardRx * DEG + s.float * Math.sin(t * 1.1 + 1) * 0.012, s.cardRy * DEG, s.cardRz * DEG, 'YXZ');

    card.front.uBase.value = s.base;
    card.back.uBase.value = s.base;
    card.front.uSweepPos.value = s.fSweep;
    card.front.uSweepInt.value = s.fSweepInt;
    card.front.uPulse.value = s.fPulse;
    card.front.uPulseInt.value = s.fPulseInt;
    card.front.uGlow.value = s.fGlow;
    card.front.uGold.value = s.gold;
    card.back.uGold.value = s.gold;
    card.edge.color.lerpColors(EDGE_SILVER, EDGE_GOLD, Math.min(1, Math.max(0, s.gold * 1.6 - 0.6)));
    card.back.uSweepPos.value = s.bSweep;
    card.back.uSweepInt.value = s.bSweepInt;
    card.back.uPulse.value = s.bPulse;
    card.back.uPulseInt.value = s.bPulseInt;

    // Segunda instância: verso visível, surge de trás do cartão principal.
    const show2 = s.card2 > 0.5;
    card2.group.visible = show2;
    let c2 = null;
    if (show2) {
      const y2 = s.card2Y + Math.sin(t * 1.3 + 2) * 0.02;
      card2.group.position.set(0, y2, s.card2Z);
      card2.group.rotation.set(s.card2Rx * DEG, Math.PI, 0, 'YXZ');
      card2.back.uBase.value = s.base2;
      card2.front.uBase.value = s.base2;
      card2.front.uGold.value = card2.back.uGold.value = 1;
      card2.edge.color.copy(EDGE_GOLD);
      c2 = { x: 0, y: y2, z: s.card2Z };
    }

    // No filme do escritório a câmera e os circuitos têm posição própria (não seguem o cartão).
    if (phone) c2 = phone.apply(s) ?? c2;
    rig.apply(s, office ? 0 : s.cardY);
    lighting.apply(s);
    stage.apply(s, y, c2);
    circuits.apply(s, office ? s.circY : s.cardY, t);
    return s;
  }

  let lastSamples = 0;
  function renderAt(t, samples = 1) {
    const s = apply(t);
    if (office) titles.apply(t);
    else titles.apply(s.title, s.gold);
    post.final.uTitle.value = office || s.title > 0 ? 1 : 0;
    post.final.uFade.value = s.fade;
    post.final.uExposure.value = s.exposure;
    post.final.uSeed.value = Math.round(t * FILM.fps) % 977;
    const shutter = FILM.shutter / FILM.fps;
    post.render(scene, rig, (dt) => apply(t + dt), samples, shutter, (i) => stage.jitter(i));
    lastSamples = samples;
  }

  return {
    renderer, scene, timeline, canvas,
    renderAt,
    renderFrame(i, samples) { renderAt(i / FILM.fps, samples); },
    renderCover(samples) { if (cover) renderAt(cover.t, samples); },
    get lastSamples() { return lastSamples; },
  };
}
