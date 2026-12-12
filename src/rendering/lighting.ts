import { DirectionalLight, HemisphereLight, type Scene } from 'three';

export type StudioLights = {
  dispose: () => void;
};

export function addLighting(scene: Scene): StudioLights {
  const sky = new HemisphereLight('#fff4ea', '#8d7568', 0.85);
  const key = new DirectionalLight('#fffaf4', 2.4);
  key.position.set(2.2, 4.2, 3.1);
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

  const fill = new DirectionalLight('#d7e4ff', 0.55);
  fill.position.set(-2.4, 2.2, -1.6);

  scene.add(sky, key, key.target, fill);
  return {
    dispose() {
      sky.dispose();
      key.dispose();
      fill.dispose();
      scene.remove(sky, key, key.target, fill);
    },
  };
}
