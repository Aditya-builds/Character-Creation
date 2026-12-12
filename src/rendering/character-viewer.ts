import { Mesh, MeshStandardMaterial, CircleGeometry, type Object3D } from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { bodyFrame, createCamera, faceFrame, type CameraFrame } from './camera';
import { addLighting } from './lighting';
import { loadCharacter, type LoadedCharacter } from './model-loader';
import { createRenderer, disposeRenderer, resizeRenderer } from './renderer';
import { createScene } from './scene';

export type ViewerHandle = {
  showBody: () => void;
  showFace: () => void;
  dispose: () => void;
};

export function mountCharacterViewer(
  viewport: HTMLElement,
  canvas: HTMLCanvasElement,
  onLoaded: (character: LoadedCharacter) => void,
  onError: (message: string) => void,
): ViewerHandle {
  const scene = createScene();
  const camera = createCamera(1);
  const renderer = createRenderer(canvas);
  const lights = addLighting(scene);
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.maxPolarAngle = Math.PI * 0.92;
  controls.minPolarAngle = 0.08;

  const floor = new Mesh(
    new CircleGeometry(2.4, 48),
    new MeshStandardMaterial({ color: '#d9d0c4', roughness: 0.92, metalness: 0 }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  let frame = 0;
  let stopped = false;
  let characterRoot: Object3D | null = null;
  let bodyView: CameraFrame | null = null;
  let faceView: CameraFrame | null = null;

  const applyFrame = (next: CameraFrame) => {
    // Finish any in-progress damping first. Otherwise the next update
    // mixes leftover rotation into the view we just set.
    controls.enableDamping = false;
    controls.update();
    camera.position.copy(next.position);
    controls.target.copy(next.target);
    controls.update();
    controls.enableDamping = true;
  };

  const resize = () => {
    const bounds = viewport.getBoundingClientRect();
    resizeRenderer(renderer, camera, bounds.width, bounds.height);
  };

  const observer = new ResizeObserver(resize);
  observer.observe(viewport);
  resize();

  const tick = () => {
    if (stopped) return;
    controls.update();
    renderer.render(scene, camera);
    frame = window.requestAnimationFrame(tick);
  };
  tick();

  loadCharacter()
    .then((character) => {
      if (stopped) return;
      characterRoot = character.root;
      scene.add(character.root);
      const height = character.bounds.max.y - character.bounds.min.y;
      controls.minDistance = Math.max(0.35, height * 0.22);
      controls.maxDistance = Math.max(4, height * 4.2);
      bodyView = bodyFrame(character.bounds);
      faceView = faceFrame(character.bounds);
      applyFrame(bodyView);
      onLoaded(character);
    })
    .catch((error: unknown) => {
      const message = error instanceof Error ? error.message : 'The character model could not be loaded.';
      onError(message);
    });

  return {
    showBody() {
      if (bodyView) applyFrame(bodyView);
    },
    showFace() {
      if (faceView) applyFrame(faceView);
    },
    dispose() {
      stopped = true;
      window.cancelAnimationFrame(frame);
      observer.disconnect();
      controls.dispose();
      lights.dispose();
      floor.geometry.dispose();
      (floor.material as MeshStandardMaterial).dispose();
      characterRoot?.traverse((object) => {
        const mesh = object as Mesh;
        if (!mesh.isMesh) return;
        mesh.geometry.dispose();
        const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        for (const material of materials) material.dispose();
      });
      disposeRenderer(renderer);
    },
  };
}
