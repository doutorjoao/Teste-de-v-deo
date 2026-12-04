// Modelo tridimensional do cartão: corpo extrudado com chanfro + duas faces mapeadas.
import * as THREE from 'three';
import { CARD } from '../config.js';
import { createFaceMaterial, createEdgeMaterial } from './materials.js';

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

function faceGeometry() {
  const { width, height, bevel, corner } = CARD;
  const g = new THREE.ShapeGeometry(roundedRect(width - bevel * 2, height - bevel * 2, Math.max(0.001, corner - bevel)), 8);
  // UV = arte inteira sobre a face (a página do PDF de ponta a ponta, sem deformar).
  const pos = g.attributes.position;
  const uv = g.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    uv.setXY(i, pos.getX(i) / width + 0.5, pos.getY(i) / height + 0.5);
  }
  uv.needsUpdate = true;
  return g;
}

function bodyGeometry() {
  const { width, height, thickness, bevel, corner } = CARD;
  const g = new THREE.ExtrudeGeometry(roundedRect(width - bevel * 2, height - bevel * 2, Math.max(0.001, corner - bevel)), {
    depth: thickness - bevel * 2,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 3,
    curveSegments: 8,
  });
  g.translate(0, 0, -(thickness - bevel * 2) / 2);
  return g;
}

let shared;

export function createCard(textures) {
  shared ??= { face: faceGeometry(), body: bodyGeometry() };
  const group = new THREE.Group();
  const frontMat = createFaceMaterial(textures.front, 'front');
  const backMat = createFaceMaterial(textures.back, 'back');
  const edgeMat = createEdgeMaterial();

  const body = new THREE.Mesh(shared.body, edgeMat);
  const z = CARD.thickness / 2 + 0.0006;
  const front = new THREE.Mesh(shared.face, frontMat);
  front.position.z = z;
  const back = new THREE.Mesh(shared.face, backMat);
  back.position.z = -z;
  back.rotation.y = Math.PI;
  group.add(body, front, back);

  return {
    group,
    front: frontMat.userData.uniforms,
    back: backMat.userData.uniforms,
    edge: edgeMat,
    materials: [frontMat, backMat, edgeMat],
  };
}
