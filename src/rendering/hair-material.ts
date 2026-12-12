import { Color, MeshStandardMaterial, Vector3, type Material } from 'three';
import type { HairSettings } from '../character/specification/hair';
import { hairFragmentSource, hexToLinear, materialReceivesHairColor, paintedHairLinear } from './hair-adjust';

type HairUniforms = {
  uHairReference: { value: Vector3 };
  uHairColor: { value: Vector3 };
  uHairHighlight: { value: Vector3 };
  uHairHighlightAmount: { value: number };
};

const FRAGMENT = hairFragmentSource();
const DECLARATIONS = `
uniform vec3 uHairReference;
uniform vec3 uHairColor;
uniform vec3 uHairHighlight;
uniform float uHairHighlightAmount;
`;

function writeUniforms(uniforms: HairUniforms, settings: HairSettings): void {
  const color = hexToLinear(settings.color);
  const highlight = hexToLinear(settings.highlight);
  uniforms.uHairColor.value.set(color[0], color[1], color[2]);
  uniforms.uHairHighlight.value.set(highlight[0], highlight[1], highlight[2]);
  uniforms.uHairHighlightAmount.value = settings.highlightAmount;
}

function install(material: MeshStandardMaterial, settings: HairSettings): void {
  const reference = paintedHairLinear();
  const uniforms: HairUniforms = {
    uHairReference: { value: new Vector3(reference[0], reference[1], reference[2]) },
    uHairColor: { value: new Vector3() },
    uHairHighlight: { value: new Vector3() },
    uHairHighlightAmount: { value: 0 },
  };
  writeUniforms(uniforms, settings);
  material.userData.hairUniforms = uniforms;
  material.userData.hairSettings = settings;
  const previous = material.onBeforeCompile;
  material.onBeforeCompile = (shader, renderer) => {
    previous.call(material, shader, renderer);
    writeUniforms(uniforms, material.userData.hairSettings as HairSettings);
    Object.assign(shader.uniforms, uniforms);
    if (!shader.fragmentShader.includes('#include <map_fragment>')) return;
    shader.fragmentShader = shader.fragmentShader.replace('void main() {', `${DECLARATIONS}\nvoid main() {`);
    shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>\n${FRAGMENT}`);
  };
  const previousKey = material.customProgramCacheKey.bind(material);
  material.customProgramCacheKey = () => `${previousKey()} hair-color-1`;
  material.color = new Color(0xffffff);
  material.needsUpdate = true;
  material.userData.hairShader = true;
}

export function applyHairCards(material: Material, settings: HairSettings): void {
  if (!(material instanceof MeshStandardMaterial)) return;
  if (!materialReceivesHairColor(material.name) || !material.map) return;
  material.userData.hairSettings = settings;
  if (!material.userData.hairShader) {
    install(material, settings);
    return;
  }
  const uniforms = material.userData.hairUniforms as HairUniforms | undefined;
  if (uniforms) writeUniforms(uniforms, settings);
}
