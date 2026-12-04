// Pós-processamento. Cada quadro final é a média de N subamostras: cada uma com um instante
// dentro do obturador (motion blur), um ponto da abertura da lente (profundidade de campo
// real) e um deslocamento subpixel (antialiasing). Depois: bloom, curva de filme, assinatura,
// vinheta, grão e fade.
import * as THREE from 'three';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';

function halton(i, b) {
  let f = 1, r = 0;
  while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); }
  return r;
}

// Amostras fixas (iguais em todos os quadros): imagem estável, sem cintilação.
function samplePattern(n) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const u = halton(i + 1, 2), v = halton(i + 1, 3);
    const r = Math.sqrt((i + 0.5) / n);
    const a = i * 2.39996323; // ângulo áureo: disco uniforme
    out.push({
      px: u - 0.5, py: v - 0.5,
      lx: n === 1 ? 0 : r * Math.cos(a), ly: n === 1 ? 0 : r * Math.sin(a),
      // instante no obturador, embaralhado em relação à lente
      time: n === 1 ? 0 : ((i * 7) % n + 0.5) / n - 0.5,
    });
  }
  return out;
}

const fsVertex = /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

export function createPost(renderer, width, height) {
  const hdr = { type: THREE.HalfFloatType, colorSpace: THREE.LinearSRGBColorSpace, depthBuffer: false };
  const rtSceneAA = new THREE.WebGLRenderTarget(width, height, { ...hdr, depthBuffer: true, samples: 4 });
  const rtScene = new THREE.WebGLRenderTarget(width, height, { ...hdr, depthBuffer: true });
  const rtAccum = new THREE.WebGLRenderTarget(width, height, hdr);

  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
  quad.frustumCulled = false;
  const ortho = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  const addMat = new THREE.ShaderMaterial({
    uniforms: { tDiffuse: { value: null }, uWeight: { value: 1 } },
    vertexShader: fsVertex,
    fragmentShader: /* glsl */ `
      uniform sampler2D tDiffuse; uniform float uWeight; varying vec2 vUv;
      void main() { gl_FragColor = vec4(min(texture2D(tDiffuse, vUv).rgb, vec3(24.0)) * uWeight, 1.0); }`,
    blending: THREE.CustomBlending,
    blendEquation: THREE.AddEquation,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneFactor,
    depthTest: false,
    depthWrite: false,
  });

  const bloom = new UnrealBloomPass(new THREE.Vector2(width, height), 0.22, 0.55, 0.92);

  const finalMat = new THREE.ShaderMaterial({
    uniforms: {
      tDiffuse: { value: null },
      tTitle: { value: null },
      uTitle: { value: 0 },
      uFade: { value: 1 },
      uExposure: { value: 1 },
      uVignette: { value: 0.5 },
      uGrain: { value: 0.016 },
      uSeed: { value: 0 },
      uRes: { value: new THREE.Vector2(width, height) },
    },
    vertexShader: fsVertex,
    fragmentShader: /* glsl */ `
      uniform sampler2D tDiffuse; uniform sampler2D tTitle;
      uniform float uTitle, uFade, uExposure, uVignette, uGrain, uSeed;
      uniform vec2 uRes;
      varying vec2 vUv;
      float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      vec3 toSRGB(vec3 c) { return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }
      // Linear até 0.62 (fidelidade da arte), ombro suave acima disso (altas luzes do metal).
      vec3 film(vec3 c) {
        const float k = 0.62;
        vec3 hi = k + (1.0 - k) * tanh((c - k) / (1.0 - k));
        return mix(c, hi, step(k, c));
      }
      void main() {
        vec3 c = max(texture2D(tDiffuse, vUv).rgb, 0.0) * uExposure;
        c = toSRGB(film(c));
        vec2 p = vUv - 0.5;
        float v = smoothstep(0.25, 0.95, length(p * vec2(1.0, 1.25)));
        c *= 1.0 - v * uVignette;
        vec4 t = texture2D(tTitle, vUv);
        c = c * (1.0 - t.a * uTitle) + t.rgb * uTitle;
        float g = hash(gl_FragCoord.xy + uSeed * 17.0) - 0.5;
        c += g * uGrain * (0.35 + 0.65 * smoothstep(0.0, 0.25, dot(c, vec3(0.333))));
        c *= uFade;
        gl_FragColor = vec4(c, 1.0);
      }`,
    depthTest: false,
    depthWrite: false,
  });

  const patterns = new Map();
  const right = new THREE.Vector3(), up = new THREE.Vector3(), fwd = new THREE.Vector3(), focus = new THREE.Vector3(), base = new THREE.Vector3();

  return {
    final: finalMat.uniforms,
    /**
     * @param setTime (dt) => void  aplica o estado da timeline no instante do subquadro
     * @param rig     rig da câmera (camera, focusDistance, aperture)
     */
    render(scene, rig, setTime, samples, shutterSeconds, onSample) {
      if (!patterns.has(samples)) patterns.set(samples, samplePattern(samples));
      const pattern = patterns.get(samples);
      const target = samples < 4 ? rtSceneAA : rtScene;
      const camera = rig.camera;

      renderer.setRenderTarget(rtAccum);
      renderer.setClearColor(0x000000, 1);
      renderer.clear();

      let si = 0;
      for (const sp of pattern) {
        setTime(sp.time * shutterSeconds);
        onSample?.(si++);
        // Lente fina: desloca a câmera dentro da abertura e mantém o plano de foco fixo.
        if (rig.aperture > 0 && samples > 1) {
          camera.matrixWorld.extractBasis(right, up, fwd);
          base.copy(camera.position);
          focus.copy(base).addScaledVector(fwd, -rig.focusDistance);
          camera.position.addScaledVector(right, sp.lx * rig.aperture).addScaledVector(up, sp.ly * rig.aperture);
          camera.lookAt(focus);
          camera.updateMatrixWorld();
        }
        if (samples > 1) camera.setViewOffset(width, height, sp.px, sp.py, width, height);
        else camera.clearViewOffset();

        renderer.setRenderTarget(target);
        renderer.clear();
        renderer.render(scene, camera);

        addMat.uniforms.tDiffuse.value = target.texture;
        addMat.uniforms.uWeight.value = 1 / pattern.length;
        quad.material = addMat;
        renderer.setRenderTarget(rtAccum);
        const ac = renderer.autoClear;
        renderer.autoClear = false;
        renderer.render(quad, ortho);
        renderer.autoClear = ac;
      }
      camera.clearViewOffset();

      bloom.render(renderer, null, rtAccum, 0, false);

      finalMat.uniforms.tDiffuse.value = rtAccum.texture;
      quad.material = finalMat;
      renderer.setRenderTarget(null);
      renderer.render(quad, ortho);
    },
  };
}
