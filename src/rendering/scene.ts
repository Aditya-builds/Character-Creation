import { Color, Scene } from 'three';

const STUDIO = '#e7e0d6';

export function createScene(): Scene {
  const scene = new Scene();
  scene.background = new Color(STUDIO);
  return scene;
}
