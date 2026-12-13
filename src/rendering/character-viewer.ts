import { Box3, Mesh, MeshStandardMaterial, CircleGeometry, type Object3D } from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { createCamera, frameBounds, type CameraFrame, type CameraSide } from './camera';
import { addLighting } from './lighting';
import {
  captureMorphInfluences,
  hasMorphTarget,
  loadCharacter,
  readMorphInfluence,
  resetMorphInfluences,
  restoreAuthoredMorphInfluences,
  setMorphInfluence,
  type LoadedCharacter,
} from './model-loader';
import { createRenderer, disposeRenderer, resizeRenderer } from './renderer';
import { createScene } from './scene';
import { applySkinAppearance } from './skin-material';
import { disposeBaseMeshLook, presentBaseMesh } from './base-mesh-look';
import { applyWardrobe, disposeWardrobe } from './wardrobe';
import type { SkinSettings } from '../character/specification/skin';
import type { HairSettings } from '../character/specification/hair';
import type { ClothingSettings } from '../character/specification/clothing';

export type ViewerHandle = {
  showBody: () => void;
  showFace: () => void;
  showFront: () => void;
  showSide: () => void;
  showRear: () => void;
  resetCamera: () => void;
  setMorph: (name: string, value: number) => void;
  resetMorphs: () => void;
  restoreAuthoredMorphs: () => void;
  readMorph: (name: string) => number;
  hasMorph: (name: string) => boolean;
  applySkin: (settings: SkinSettings) => void;
  applyWardrobe: (hair: HairSettings, clothing: ClothingSettings) => void;
  dispose: () => void;
};

type CameraPreset = 'front' | 'face' | 'side' | 'rear' | 'free';

export function mountCharacterViewer(
  viewport: HTMLElement,
  canvas: HTMLCanvasElement,
  onLoaded: (character: LoadedCharacter) => void,
  onError: (message: string) => void,
  onViewFree?: () => void,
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
  let authoredMorphs = new Map<string, number>();
  let bounds: Box3 | null = null;
  let headBounds: Box3 | null = null;
  let preset: CameraPreset = 'front';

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

  const showPreset = (next: Exclude<CameraPreset, 'free'>) => {
    const box = next === 'face' ? headBounds : bounds;
    if (!box) return;
    const side: CameraSide = next === 'side' ? 'side' : next === 'rear' ? 'rear' : 'front';
    preset = next;
    applyFrame(frameBounds(box, camera.fov, camera.aspect, undefined, side));
  };

  const resize = () => {
    const view = viewport.getBoundingClientRect();
    resizeRenderer(renderer, camera, view.width, view.height);
    if (preset !== 'free') showPreset(preset);
  };

  controls.addEventListener('start', () => {
    if (preset === 'free') return;
    preset = 'free';
    onViewFree?.();
  });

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
    .then(async (character) => {
      if (stopped) return;
      characterRoot = character.root;
      authoredMorphs = captureMorphInfluences(character.root);
      scene.add(character.root);
      if (character.modelId === 'base-mesh-female') await presentBaseMesh(character.root, scene);
      if (stopped) return;
      bounds = new Box3().setFromObject(character.root);
      headBounds = character.headBounds;
      const height = bounds.max.y - bounds.min.y;
      controls.minDistance = Math.max(0.35, height * 0.22);
      controls.maxDistance = Math.max(4, height * 4.2);
      showPreset('front');
      onLoaded(character);
    })
    .catch((error: unknown) => {
      const message = error instanceof Error ? error.message : 'The character model could not be loaded.';
      onError(message);
    });

  return {
    showBody() {
      showPreset('front');
    },
    showFace() {
      showPreset('face');
    },
    showFront() {
      showPreset('front');
    },
    showSide() {
      showPreset('side');
    },
    showRear() {
      showPreset('rear');
    },
    resetCamera() {
      showPreset('front');
    },
    setMorph(name, value) {
      if (characterRoot) setMorphInfluence(characterRoot, name, value);
    },
    resetMorphs() {
      if (characterRoot) resetMorphInfluences(characterRoot);
    },
    restoreAuthoredMorphs() {
      if (characterRoot) restoreAuthoredMorphInfluences(characterRoot, authoredMorphs);
    },
    readMorph(name) {
      return characterRoot ? readMorphInfluence(characterRoot, name) : 0;
    },
    hasMorph(name) {
      return characterRoot ? hasMorphTarget(characterRoot, name) : false;
    },
    applySkin(settings) {
      if (characterRoot) applySkinAppearance(characterRoot, settings);
    },
    applyWardrobe(hair, clothing) {
      if (characterRoot) applyWardrobe(characterRoot, hair, clothing);
    },
    dispose() {
      stopped = true;
      window.cancelAnimationFrame(frame);
      observer.disconnect();
      controls.dispose();
      lights.dispose();
      floor.geometry.dispose();
      (floor.material as MeshStandardMaterial).dispose();
      if (characterRoot) {
        disposeBaseMeshLook(characterRoot);
        disposeWardrobe(characterRoot);
      }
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
