// Palco: superfície preta polida (reflexo real via Reflector + sombra de contato analítica)
// e um fundo de estúdio que mal se revela.
import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { CARD, FLOOR_Y } from '../config.js';

const floorShader = {
  name: 'JPFloor',
  uniforms: {
    color: { value: null },
    tDiffuse: { value: null },
    textureMatrix: { value: null },
    uReflect: { value: 0.3 },
    uPool: { value: 0 },
    uCard: { value: new THREE.Vector4() },   // x, z, yaw, altura da borda inferior
    uCard2: { value: new THREE.Vector4(0, 0, 0, 99) },
    uHalf: { value: CARD.width / 2 },
    uJitter: { value: 0 },
  },
  vertexShader: /* glsl */ `
    uniform mat4 textureMatrix;
    varying vec4 vUv4;
    varying vec3 vWorld;
    void main() {
      vUv4 = textureMatrix * vec4(position, 1.0);
      vWorld = (modelMatrix * vec4(position, 1.0)).xyz;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }`,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float uReflect;
    uniform float uPool;
    uniform vec4 uCard;
    uniform vec4 uCard2;
    uniform float uHalf;
    uniform float uJitter;
    varying vec4 vUv4;
    varying vec3 vWorld;
    float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }

    float contact(vec4 c) {
      vec2 dir = vec2(cos(c.z), -sin(c.z));
      vec2 p = vWorld.xz - c.xy;
      float t = clamp(dot(p, dir), -uHalf, uHalf);
      float d = length(p - dir * t);
      float soft = 0.16 + c.w * 0.9;
      return exp(-d * d / (soft * soft)) * 0.9 / (1.0 + c.w * 2.2);
    }

    void main() {
      vec2 uv = vUv4.xy / vUv4.w;
      // Reflexo levemente difuso: polido, mas não um espelho. As amostras giram por pixel
      // (e por subquadro), então a média vira um desfoque contínuo, sem "fantasmas".
      float ang = hash(gl_FragCoord.xy + uJitter * 31.7) * 6.2831853;
      mat2 rot = mat2(cos(ang), -sin(ang), sin(ang), cos(ang));
      vec3 r = vec3(0.0);
      for (int i = 0; i < 6; i++) {
        float fi = float(i);
        float a = fi * 2.39996;
        vec2 o = rot * (vec2(cos(a), sin(a)) * sqrt((fi + 0.5) / 6.0));
        r += texture2D(tDiffuse, uv + o * vec2(0.0035, 0.006)).rgb;
      }
      r /= 6.0;

      float rr = dot(vWorld.xz, vWorld.xz);
      float fall = exp(-rr / 60.0);
      vec3 pool = vec3(0.0105, 0.0105, 0.011) * uPool * exp(-rr / 22.0);
      float sh = max(contact(uCard), contact(uCard2));
      vec3 col = pool * (1.0 - sh) + r * uReflect * fall * (1.0 - sh * 0.6);
      gl_FragColor = vec4(col, 1.0);
    }`,
};

const backdropShader = {
  uniforms: { uInt: { value: 0 } },
  vertexShader: /* glsl */ `
    varying vec2 vP;
    void main() { vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: /* glsl */ `
    uniform float uInt;
    varying vec2 vP;
    void main() {
      vec2 p = vP - vec2(0.0, 2.5);
      float g = exp(-dot(p * vec2(1.0, 0.75), p * vec2(1.0, 0.75)) / 70.0);
      gl_FragColor = vec4(vec3(0.0085, 0.0085, 0.009) * g * uInt, 1.0);
    }`,
};

export function createStage(scene, { width, height }) {
  const floor = new Reflector(new THREE.PlaneGeometry(120, 120), {
    textureWidth: width / 2,
    textureHeight: height / 2,
    clipBias: 0.002,
    shader: floorShader,
  });
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = FLOOR_Y;
  scene.add(floor);
  const fu = floor.material.uniforms;

  const backdrop = new THREE.Mesh(new THREE.PlaneGeometry(90, 50), new THREE.ShaderMaterial(backdropShader));
  backdrop.position.set(0, 8, -14);
  scene.add(backdrop);
  const bu = backdrop.material.uniforms;

  const DEG = Math.PI / 180;
  const bottomGap = (y) => Math.max(0, y - CARD.height / 2 - FLOOR_Y);
  return {
    floor,
    jitter(i) { fu.uJitter.value = i; },
    apply(s, cardY, card2) {
      floor.visible = s.reflect > 0.001 || s.pool > 0.001;
      fu.uReflect.value = s.reflect;
      fu.uPool.value = s.pool;
      fu.uCard.value.set(s.cardX, s.cardZ, s.cardRy * DEG, bottomGap(cardY));
      if (card2) fu.uCard2.value.set(card2.x, card2.z, 0, bottomGap(card2.y));
      else fu.uCard2.value.set(0, 0, 0, 99);
      bu.uInt.value = s.backdrop;
    },
  };
}
