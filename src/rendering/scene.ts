import { Color, Scene } from 'three';

const STUDIO = '#d5d0c8';

export function createScene(): Scene {
  const scene = new Scene();
  scene.background = new Color(STUDIO);
  return scene;
}
