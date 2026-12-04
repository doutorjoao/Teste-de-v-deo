// Estúdio de iluminação virtual: softboxes e strip lights viram um environment map (PMREM)
// para os reflexos metálicos; key, rims e top atuam como luzes diretas.
import * as THREE from 'three';

function panel(scene, { w, h, pos, intensity }) {
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(intensity, intensity, intensity * 1.02), side: THREE.DoubleSide }),
  );
  m.position.set(...pos);
  m.lookAt(0, 0, 0);
  scene.add(m);
}

function buildStudioEnvironment(renderer) {
  const s = new THREE.Scene();
  s.background = new THREE.Color(0x000000);
  // Key ampla e suave (frente, alto, esquerda).
  panel(s, { w: 9, h: 6, pos: [-7, 7, 9], intensity: 5 });
  // Strip lights verticais: reflexos metálicos controlados.
  panel(s, { w: 0.7, h: 12, pos: [6.5, 1, 9], intensity: 10 });
  panel(s, { w: 0.35, h: 10, pos: [1.5, 0, 12], intensity: 6.5 });
  // Rims laterais/traseiras: recortam as bordas.
  panel(s, { w: 1.2, h: 12, pos: [-11, 2, -3], intensity: 14 });
  panel(s, { w: 1.2, h: 12, pos: [11, 3, -4], intensity: 14 });
  // Topo difuso e preenchimento baixo.
  panel(s, { w: 14, h: 8, pos: [0, 13, 1], intensity: 1.6 });
  panel(s, { w: 10, h: 5, pos: [3, -4, 10], intensity: 0.25 });
  const pmrem = new THREE.PMREMGenerator(renderer);
  const rt = pmrem.fromScene(s, 0.015, 0.1, 60);
  pmrem.dispose();
  s.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); });
  return rt.texture;
}

export function createLighting(renderer, scene) {
  scene.environment = buildStudioEnvironment(renderer);

  const key = new THREE.DirectionalLight(0xf5f5f5, 1);
  key.position.set(-5, 6, 9);
  const rimL = new THREE.DirectionalLight(0xf5f5f5, 1);
  rimL.position.set(-9, 2, -5);
  const rimR = new THREE.DirectionalLight(0xf5f5f5, 1);
  rimR.position.set(9, 3, -5);
  const top = new THREE.DirectionalLight(0xf5f5f5, 1);
  top.position.set(0, 10, 2);
  const fill = new THREE.AmbientLight(0xf5f5f5, 1);
  scene.add(key, rimL, rimR, top, fill);

  const DEG = Math.PI / 180;
  return {
    apply(s) {
      scene.environmentIntensity = s.envInt;
      scene.environmentRotation.set(0, s.envRot * DEG, 0);
      // A key acompanha a rotação do estúdio: a luz "descobre" o produto.
      const a = (s.keyAz) * DEG;
      key.position.set(Math.sin(a) * 10, 6, Math.cos(a) * 10);
      key.intensity = s.keyInt;
      rimL.intensity = s.rimInt;
      rimR.intensity = s.rimInt;
      top.intensity = s.topInt;
      fill.intensity = s.fillInt;
    },
  };
}
