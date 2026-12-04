// Câmera de cinema: rig orbital (alvo + distância + azimute + elevação) com lente longa.
// Foco e abertura são usados pelo pós-processamento para a profundidade de campo real.
import * as THREE from 'three';

const DEG = Math.PI / 180;

export function createCamera(aspect) {
  const camera = new THREE.PerspectiveCamera(20, aspect, 0.5, 120);
  const target = new THREE.Vector3();
  return {
    camera,
    target,
    focusDistance: 10,
    aperture: 0,
    apply(s, cardY) {
      target.set(s.camTx, cardY + s.camTy, 0);
      const az = s.camAz * DEG;
      const el = s.camEl * DEG;
      camera.position.set(
        target.x + s.camDist * Math.sin(az) * Math.cos(el),
        target.y + s.camDist * Math.sin(el),
        target.z + s.camDist * Math.cos(az) * Math.cos(el),
      );
      camera.up.set(0, 1, 0);
      camera.lookAt(target);
      camera.rotateZ(s.camRoll * DEG);
      camera.updateMatrixWorld();
      this.focusDistance = s.camDist + s.focusOff;
      this.aperture = s.aperture;
    },
  };
}
