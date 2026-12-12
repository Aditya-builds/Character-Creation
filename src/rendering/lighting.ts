import { DirectionalLight, HemisphereLight, type Scene } from 'three';

export type StudioLights = {
  dispose: () => void;
};

export function addLighting(scene: Scene): StudioLights {
  const sky = new HemisphereLight('#f7f4ef', '#c4b2a4', 0.55);
  const key = new DirectionalLight('#fff6ee', 1.35);
  key.position.set(1.6, 3.6, 2.6);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.near = 0.5;
  key.shadow.camera.far = 12;
  key.shadow.camera.left = -2.2;
  key.shadow.camera.right = 2.2;
  key.shadow.camera.top = 2.6;
  key.shadow.camera.bottom = -0.4;
  key.shadow.bias = -0.00015;
  key.shadow.normalBias = 0.02;
  key.shadow.radius = 2;

  const fill = new DirectionalLight('#d5e2ff', 0.38);
  fill.position.set(-2.6, 1.8, 1.4);
  const rim = new DirectionalLight('#fff1e4', 0.7);
  rim.position.set(-1.4, 2.6, -2.8);

  scene.add(sky, key, key.target, fill, rim);
  return {
    dispose() {
      sky.dispose();
      key.dispose();
      fill.dispose();
      rim.dispose();
      scene.remove(sky, key, key.target, fill, rim);
    },
  };
}
