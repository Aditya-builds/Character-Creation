import {
  Box3,
  Color,
  Mesh,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  CircleGeometry,
  PMREMGenerator,
  SkinnedMesh,
  type Object3D,
} from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { applyBodyHeight, applyBodyShape, installBodyShapes } from './body-shape';
import { applyMannequin } from './mannequin';
import { attachUnderwear } from './underwear';
import { applyOutfit } from './outfits/halter-dress';
import type { SculptParameterId } from '../character/specification/parameters';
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
  applyWardrobe: (hair: HairSettings) => void;
  applyOutfit: (clothing: ClothingSettings) => void;
  syncFigure: (sculpt: Record<SculptParameterId, number>, reframe?: boolean) => void;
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

  const pmrem = new PMREMGenerator(renderer);
  const environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = environment;
  pmrem.dispose();

  const floor = new Mesh(
    new CircleGeometry(2.4, 48),
    new MeshStandardMaterial({ color: '#cfc6bc', roughness: 0.92, metalness: 0 }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  let frame = 0;
  let stopped = false;
  let characterRoot: Object3D | null = null;
  let bodyMesh: SkinnedMesh | null = null;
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
    .then((character) => {
      if (stopped) return;
      characterRoot = character.root;
      bodyMesh = skinnedBody(character.root);
      if (bodyMesh) {
        applyMannequin(character.root);
        installBodyShapes(bodyMesh);
        attachUnderwear(character.root);
        upgradeSkin(character.root);
      }
      authoredMorphs = captureMorphInfluences(character.root);
      scene.add(character.root);
      bounds = character.bounds;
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
    applyWardrobe(hair) {
      if (characterRoot) applyWardrobe(characterRoot, hair);
    },
    applyOutfit(clothing) {
      if (characterRoot && bodyMesh) applyOutfit(characterRoot, bodyMesh, clothing);
    },
    syncFigure(sculpt, reframe = false) {
      if (!characterRoot || !bodyMesh) return;
      applyBodyShape(characterRoot, sculpt);
      applyBodyHeight(characterRoot, bodyMesh, sculpt.height);
      const box = new Box3().setFromObject(characterRoot);
      const span = box.max.y - box.min.y;
      if (span > 0.2) {
        bounds = box;
        const head = box.clone();
        head.min.y = box.max.y - span * 0.2;
        headBounds = head;
        controls.minDistance = Math.max(0.35, span * 0.22);
        controls.maxDistance = Math.max(4, span * 4.2);
      }
      if (reframe && preset !== 'free') showPreset(preset === 'face' ? 'face' : preset);
    },
    dispose() {
      stopped = true;
      window.cancelAnimationFrame(frame);
      observer.disconnect();
      controls.dispose();
      lights.dispose();
      floor.geometry.dispose();
      (floor.material as MeshStandardMaterial).dispose();
      if (characterRoot) disposeWardrobe(characterRoot);
      characterRoot?.traverse((object) => {
        const mesh = object as Mesh;
        if (!mesh.isMesh) return;
        mesh.geometry.dispose();
        const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        for (const material of materials) material.dispose();
      });
      environment.dispose();
      disposeRenderer(renderer);
    },
  };
}

function skinnedBody(root: Object3D): SkinnedMesh | null {
  let found: SkinnedMesh | null = null;
  let morphs = 0;
  root.traverse((object) => {
    const mesh = object as SkinnedMesh;
    if (!mesh.isSkinnedMesh) return;
    const count = mesh.morphTargetInfluences?.length ?? 0;
    if (count > morphs) {
      found = mesh;
      morphs = count;
    }
  });
  return found;
}

function upgradeSkin(root: Object3D): void {
  root.traverse((object) => {
    const mesh = object as Mesh;
    if (!mesh.isMesh) return;
    const source = mesh.material;
    if (!(source instanceof MeshStandardMaterial) || source.name !== 'TestFemale.body') return;
    if (source instanceof MeshPhysicalMaterial && source.sheen > 0) return;
    const next = new MeshPhysicalMaterial({
      map: source.map,
      name: source.name,
      color: '#ffffff',
      roughness: 0.48,
      metalness: 0,
      sheen: 0.18,
      sheenRoughness: 0.7,
      sheenColor: new Color('#e4c4b0'),
      envMapIntensity: 0.28,
    });
    mesh.material = next;
  });
}
