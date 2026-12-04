// Materiais PBR do cartão. A arte original é o albedo; metallic/roughness/normal vêm de
// mapas independentes. Um trecho GLSL acrescenta, sobre a própria arte, a luz que varre a
// superfície, os pulsos nos circuitos e o brilho do monograma — nada é desenhado por cima.
import * as THREE from 'three';
import { ART } from '../config.js';

const ANISO = new URLSearchParams(location.search).has('noaniso') ? 0 : 0.35;
// Dourado da referência (#D4AF6A), em linear, normalizado para manter o brilho do metal.
export const GOLD_TINT = new THREE.Vector3(1.22, 0.86, 0.4);
export const GOLD = new THREE.Color(0xd4af6a);
const loader = new THREE.TextureLoader();

function load(url, srgb, anisotropy) {
  return loader.loadAsync(url).then((t) => {
    t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    t.anisotropy = anisotropy;
    t.generateMipmaps = true;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    return t;
  });
}

export async function loadCardTextures(renderer) {
  const a = Math.min(16, renderer.capabilities.getMaxAnisotropy());
  const base = import.meta.env.BASE_URL + 'textures/';
  const names = ['front', 'back'];
  const out = {};
  await Promise.all(names.map(async (n) => {
    const [albedo, orm, normal] = await Promise.all([
      load(`${base}${n}_albedo.jpg`, true, a),
      load(`${base}${n}_orm.png`, false, a),
      load(`${base}${n}_normal.jpg`, false, a),
    ]);
    out[n] = { albedo, orm, normal };
  }));
  return out;
}

const FRAG_PARS = /* glsl */ `
uniform float uBase;
uniform float uSweepPos;
uniform float uSweepInt;
uniform float uPulse;
uniform float uPulseInt;
uniform float uGlow;
uniform float uGold;
uniform vec3 uGoldTint;
uniform vec2 uLogo;
uniform vec2 uHexHalf;
uniform float uCircuitOuter;
uniform vec2 uCircuitV;
`;

const FRAG_EMISSIVE = /* glsl */ `
{
  float metal = metalnessFactor;
  vec2 uvA = vMapUv;

  // Colorização: uma frente circular nasce no monograma e converte o prateado em dourado.
  // Só o metal muda de cor; o preto do cartão e o QR Code permanecem intactos.
  vec2 dg = (uvA - uLogo) * vec2(1.0, 0.647);
  float rad = length(dg);
  float front = uGold * 1.25 - 0.06;
  float golden = smoothstep(front + 0.035, front - 0.035, rad) * step(0.001, uGold);
  float lumA = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722));
  // Branco impresso (QR Code): difuso contido, sem estourar nem ganhar bloom — leitura intacta.
  float printed = smoothstep(0.35, 0.8, lumA) * (1.0 - metal);
  diffuseColor.rgb *= mix(1.0, 0.45, printed);
  diffuseColor.rgb = mix(diffuseColor.rgb, lumA * uGoldTint, golden * metal);
  float wave = exp(-pow((rad - front) / 0.03, 2.0)) * step(0.001, uGold) * (1.0 - smoothstep(0.85, 1.0, uGold));
  vec3 art = diffuseColor.rgb;

  // Luz própria mínima: mantém a arte fiel e legível mesmo fora dos reflexos.
  vec3 glowCol = art * uBase;

  // Linha de luz que percorre a superfície (levemente inclinada).
  float q = uvA.x + (uvA.y - 0.5) * 0.22;
  float dq = q - uSweepPos;
  float core = exp(-dq * dq / (0.012 * 0.012));
  float halo = exp(-dq * dq / (0.07 * 0.07));
  glowCol += art * (core * 1.5 + halo * 0.35) * uSweepInt * mix(2.4, 2.0, metal) * (1.0 - printed);

  // Pulsos que viajam pelos circuitos em direção ao monograma.
  float d = abs(uvA.x - uLogo.x);
  float inV = step(uCircuitV.x, uvA.y) * step(uvA.y, uCircuitV.y);
  float zone = step(uHexHalf.x * 0.98, d) * step(d, uCircuitOuter) * inV;
  float s = (uCircuitOuter - d) / (uCircuitOuter - uHexHalf.x);
  float pulse = 0.0;
  for (int k = 0; k < 3; k++) {
    float p = uPulse - float(k) * 0.62;
    float ds = s - p;
    pulse += exp(-ds * ds / 0.004) * 1.1 + smoothstep(p - 0.45, p, s) * step(s, p) * 0.22;
  }
  glowCol += art * metal * zone * pulse * uPulseInt;

  // Monograma + hexágono em evidência.
  vec2 dl = (uvA - uLogo) / (uHexHalf * 1.08);
  float logoMask = 1.0 - smoothstep(0.92, 1.05, max(abs(dl.x), abs(dl.y)));
  glowCol += art * metal * logoMask * uGlow;

  glowCol += art * metal * wave * 1.0;
  totalEmissiveRadiance += glowCol;
}
`;

export function createFaceMaterial(tex, face) {
  const art = ART[face];
  const uniforms = {
    uBase: { value: 0 },
    uSweepPos: { value: -1 },
    uSweepInt: { value: 0 },
    uPulse: { value: -1 },
    uPulseInt: { value: 0 },
    uGlow: { value: 0 },
    uGold: { value: 0 },
    uGoldTint: { value: GOLD_TINT },
    uLogo: { value: new THREE.Vector2(...art.logo) },
    uHexHalf: { value: new THREE.Vector2(...art.hexHalf) },
    uCircuitOuter: { value: art.circuitOuter },
    uCircuitV: { value: new THREE.Vector2(...art.circuitV) },
  };
  const mat = new THREE.MeshPhysicalMaterial({
    map: tex.albedo,
    normalMap: tex.normal,
    normalScale: new THREE.Vector2(0.75, 0.75),
    roughnessMap: tex.orm,
    metalnessMap: tex.orm,
    roughness: 1,
    metalness: 1,
    anisotropy: ANISO,
    envMapIntensity: 1.5,
  });
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\n' + FRAG_PARS)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + FRAG_EMISSIVE);
  };
  mat.customProgramCacheKey = () => 'jp-face';
  mat.userData.uniforms = uniforms;
  return mat;
}

// Corpo do cartão: metal escurecido escovado. O chanfro lapidado pega as rim lights.
export function createEdgeMaterial() {
  return new THREE.MeshPhysicalMaterial({
    color: 0x4a4a4a,
    metalness: 1,
    roughness: 0.3,
    anisotropy: 0.6,
    envMapIntensity: 1.4,
  });
}
