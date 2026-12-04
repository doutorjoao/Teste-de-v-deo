// Extensão tridimensional da marca: o hexágono duplo e as trilhas com nós do logotipo
// crescem pelo espaço atrás do cartão e depois se recolhem. Tudo é geometria real em
// camadas de profundidade; nada passa na frente do cartão.
import * as THREE from 'three';

import { GOLD } from './materials.js';

const SILVER = new THREE.Color(0xc0c0c0);

class Builder {
  constructor() { this.pos = []; this.s = []; this.delay = []; this.side = []; this.dim = []; this.idx = []; }

  // Fita com juntas em esquadria; `s` é o comprimento de arco normalizado (0..1).
  ribbon(pts, width, z, delay, dim, sScale = 1) {
    const n = pts.length;
    const len = [0];
    for (let i = 1; i < n; i++) len.push(len[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const total = len[n - 1];
    const base = this.pos.length / 3;
    for (let i = 0; i < n; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[i], c = pts[Math.min(n - 1, i + 1)];
      const d1 = norm(b[0] - a[0], b[1] - a[1]);
      const d2 = norm(c[0] - b[0], c[1] - b[1]);
      let tx = d1[0] + d2[0], ty = d1[1] + d2[1];
      if (i === 0) { tx = d2[0]; ty = d2[1]; }
      if (i === n - 1) { tx = d1[0]; ty = d1[1]; }
      const t = norm(tx, ty);
      const nx = -t[1], ny = t[0];
      const ref = i === 0 ? d2 : d1;
      const miter = 1 / Math.max(0.5, Math.abs(nx * -ref[1] + ny * ref[0]));
      const w = (width / 2) * miter;
      for (const sd of [-1, 1]) {
        this.pos.push(b[0] + nx * w * sd, b[1] + ny * w * sd, z);
        this.s.push((len[i] / total) * sScale);
        this.delay.push(delay);
        this.side.push(sd);
        this.dim.push(dim);
      }
      if (i < n - 1) {
        const k = base + i * 2;
        this.idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
      }
    }
  }

  // Nó em anel, como as terminações do logotipo. Surge quando a trilha chega até ele.
  ring(cx, cy, r, width, z, delay, dim) {
    const seg = 28;
    const pts = [];
    for (let i = 0; i <= seg; i++) {
      const a = (i / seg) * Math.PI * 2;
      pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
    }
    this.ribbon(pts, width, z, delay, dim, 0.12);
  }

  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('aS', new THREE.Float32BufferAttribute(this.s, 1));
    g.setAttribute('aDelay', new THREE.Float32BufferAttribute(this.delay, 1));
    g.setAttribute('aSide', new THREE.Float32BufferAttribute(this.side, 1));
    g.setAttribute('aDim', new THREE.Float32BufferAttribute(this.dim, 1));
    g.setIndex(this.idx);
    return g;
  }
}

function norm(x, y) {
  const l = Math.hypot(x, y) || 1;
  return [x / l, y / l];
}

// Hexágono com as proporções do logotipo (vértices em cima/embaixo, lados verticais).
function hexHalf(w, h, side) {
  const x = (w / 2) * side;
  return [[0, -h / 2], [x, -h * 0.235], [x, h * 0.235], [0, h / 2]];
}

function buildLayer(b, { w, h, z, dim, lw, up, down }) {
  for (const side of [-1, 1]) {
    b.ribbon(hexHalf(w, h, side), lw * 1.5, z, 0, dim);
    b.ribbon(hexHalf(w * 0.925, h * 0.925, side), lw * 0.7, z, 0.06, dim);
  }
  // Trilhas: saem das arestas inclinadas, fazem o desvio a 45° do logotipo e terminam em nó.
  const trace = (x0, dir, run1, jog, run2, delay) => {
    for (const side of [-1, 1]) {
      const sx = x0 * side;
      // ponto de partida sobre a aresta inclinada do hexágono
      const y0 = (h / 2 - (Math.abs(x0) / (w / 2)) * (h / 2 - h * 0.235)) * dir;
      const p = [[sx, y0], [sx, y0 + run1 * dir]];
      if (jog) p.push([sx + jog * side, y0 + (run1 + Math.abs(jog)) * dir]);
      const end = [sx + jog * side, y0 + (run1 + Math.abs(jog) + run2) * dir];
      p.push(end);
      const r = lw * 2.6;
      p[p.length - 1] = [end[0], end[1] - r * dir];
      b.ribbon(p, lw, z, delay, dim);
      b.ring(end[0], end[1], r, lw, z, delay + 0.5, dim);
    }
  };
  for (const [x0, r1, jog, r2, d] of up) trace(x0, 1, r1, jog, r2, d);
  for (const [x0, r1, jog, r2, d] of down) trace(x0, -1, r1, jog, r2, d);
}

const vertexShader = /* glsl */ `
  attribute float aS;
  attribute float aDelay;
  attribute float aSide;
  attribute float aDim;
  uniform float uGrow;
  varying float vHead;
  varying float vSide;
  varying float vDim;
  varying float vS;
  void main() {
    vHead = uGrow * 1.75 - aDelay - aS * 0.7;
    vSide = aSide;
    vDim = aDim;
    vS = aS;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }`;

const fragmentShader = /* glsl */ `
  uniform vec3 uColor;
  uniform float uInt;
  uniform float uTime;
  varying float vHead;
  varying float vSide;
  varying float vDim;
  varying float vS;
  void main() {
    float reveal = smoothstep(0.0, 0.03, vHead);
    float tip = exp(-vHead * vHead / 0.006) * step(0.0, vHead);
    float flow = exp(-pow(fract(vS * 1.4 - uTime * 0.55) - 0.5, 2.0) / 0.004);
    float edge = 1.0 - smoothstep(0.55, 1.0, abs(vSide));
    float a = reveal * edge * vDim * uInt;
    gl_FragColor = vec4(uColor * a * (0.5 + tip * 3.0 + flow * 0.5), 1.0);
  }`;

export function createCircuits(scene) {
  const b = new Builder();
  // Camada principal, logo atrás do volume de rotação do cartão.
  buildLayer(b, {
    w: 3.3, h: 3.4, z: -1.65, dim: 1, lw: 0.016,
    up: [[0.42, 0.55, 0.22, 0.9, 0.5], [0.9, 0.5, -0.22, 1.5, 0.58], [1.25, 0.75, 0.18, 0.5, 0.66]],
    down: [[0.5, 0.16, 0, 0.0, 0.55], [1.05, 0.2, 0, 0.0, 0.62]],
  });
  // Camada profunda: maior e mais discreta, dá paralaxe.
  buildLayer(b, {
    w: 4.6, h: 4.8, z: -4.2, dim: 0.3, lw: 0.02,
    up: [[0.65, 0.5, -0.3, 1.3, 0.62], [1.5, 0.8, 0.3, 1.0, 0.7]],
    down: [],
  });
  const material = new THREE.ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms: { uGrow: { value: 0 }, uInt: { value: 1 }, uTime: { value: 0 }, uColor: { value: SILVER.clone() } },
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
    transparent: true,
  });
  const mesh = new THREE.Mesh(b.geometry(), material);
  mesh.frustumCulled = false;
  const group = new THREE.Group();
  group.add(mesh);
  group.scale.setScalar(0.94);
  scene.add(group);
  const DEG = Math.PI / 180;
  return {
    group,
    apply(s, cardY, t) {
      group.visible = s.grow > 0.001;
      group.position.set(0, cardY, s.circZ);
      group.rotation.y = s.circRy * DEG;
      material.uniforms.uGrow.value = s.grow;
      material.uniforms.uInt.value = s.circInt;
      material.uniforms.uTime.value = t;
      material.uniforms.uColor.value.lerpColors(SILVER, GOLD, Math.min(1, s.gold));
    },
  };
}
