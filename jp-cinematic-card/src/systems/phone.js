// Celular genérico em 3D com o site na tela. A tela é uma textura com várias capturas
// empilhadas; `scroll` (0, 1, 2…) rola de uma para a outra como um gesto de dedo.
import * as THREE from 'three';
import { CARD } from '../config.js';

const SCREENS = 4;                 // telas em public/textures/site_strip.jpg
const SCREEN_W = 1.84;
const SCREEN_H = SCREEN_W * (844 / 390);
const BEZEL = 0.055;
const BODY_W = SCREEN_W + BEZEL * 2;
const BODY_H = SCREEN_H + BEZEL * 2;
const THICK = 0.11;
const BEVEL = 0.022;

function roundedRect(w, h, r) {
  const s = new THREE.Shape();
  const x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0, false);
  s.lineTo(x + w, y + h - r);
  s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2, false);
  s.lineTo(x + r, y + h);
  s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI, false);
  s.lineTo(x, y + r);
  s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5, false);
  return s;
}

export async function createPhone(renderer) {
  const strip = await new THREE.TextureLoader().loadAsync(import.meta.env.BASE_URL + 'textures/site_strip.jpg');
  strip.colorSpace = THREE.SRGBColorSpace;
  strip.anisotropy = Math.min(16, renderer.capabilities.getMaxAnisotropy());
  strip.wrapT = THREE.ClampToEdgeWrapping;
  strip.repeat.set(1, 1 / SCREENS);

  const group = new THREE.Group();

  // Corpo: metal escuro com aro dourado discreto, como as bordas do cartão.
  const bodyGeo = new THREE.ExtrudeGeometry(roundedRect(BODY_W - BEVEL * 2, BODY_H - BEVEL * 2, 0.24), {
    depth: THICK - BEVEL * 2, bevelEnabled: true, bevelThickness: BEVEL, bevelSize: BEVEL, bevelSegments: 4, curveSegments: 16,
  });
  bodyGeo.translate(0, 0, -(THICK - BEVEL * 2) / 2);
  const body = new THREE.Mesh(bodyGeo, new THREE.MeshPhysicalMaterial({ color: 0x5a4526, metalness: 1, roughness: 0.28, envMapIntensity: 1.5 }));

  // Vidro frontal preto (a moldura em volta da tela).
  const glass = new THREE.Mesh(
    new THREE.ShapeGeometry(roundedRect(BODY_W - BEVEL * 2, BODY_H - BEVEL * 2, 0.24), 16),
    new THREE.MeshPhysicalMaterial({ color: 0x030303, metalness: 0, roughness: 0.15, envMapIntensity: 0.3 }),
  );
  glass.position.z = THICK / 2 + 0.0008;

  // Tela: o site como luz emitida + reflexo de vidro por cima.
  const screenGeo = new THREE.ShapeGeometry(roundedRect(SCREEN_W, SCREEN_H, 0.19), 16);
  const pos = screenGeo.attributes.position, uv = screenGeo.attributes.uv;
  for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / SCREEN_W + 0.5, pos.getY(i) / SCREEN_H + 0.5);
  const screenMat = new THREE.MeshPhysicalMaterial({
    color: 0x000000, emissive: 0xffffff, emissiveMap: strip, emissiveIntensity: 0,
    metalness: 0, roughness: 0.22, envMapIntensity: 0.5, specularIntensity: 0.06,
  });
  const screen = new THREE.Mesh(screenGeo, screenMat);
  screen.position.z = THICK / 2 + 0.0016;

  group.add(body, glass, screen);
  group.visible = false;

  const DEG = Math.PI / 180;
  return {
    group,
    // Devolve a posição para a sombra de contato do palco.
    apply(s) {
      group.visible = s.phone > 0.5;
      if (!group.visible) return null;
      group.position.set(s.phoneX, s.phoneY, s.phoneZ);
      group.rotation.set(s.phoneRx * DEG, s.phoneRy * DEG, 0, 'YXZ');
      group.scale.setScalar(s.phoneScale);
      strip.offset.y = (SCREENS - 1 - Math.min(SCREENS - 1, Math.max(0, s.scroll))) / SCREENS;
      screenMat.emissiveIntensity = s.screenOn * 0.82;
      const bottom = s.phoneY - (BODY_H / 2) * s.phoneScale;
      return { x: s.phoneX, y: bottom + CARD.height / 2, z: s.phoneZ };
    },
  };
}
