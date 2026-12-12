import { Mesh, MeshStandardMaterial, Vector3, type Material, type Object3D } from 'three';
import { undertoneWeight, type SkinSettings } from '../character/specification/skin';
import {
  materialReceivesSkin,
  paintedReferenceLinear,
  skinFragmentSource,
  toneToLinear,
} from './skin-adjust';

type SkinUniforms = {
  uSkinReference: { value: Vector3 };
  uSkinTone: { value: Vector3 };
  uSkinUndertone: { value: number };
  uFreckleAmount: { value: number };
  uFreckleSize: { value: number };
  uBeautyAmount: { value: number };
  uBeautyPlacement: { value: number };
};

const FRAGMENT = skinFragmentSource();

const DECLARATIONS = `
uniform vec3 uSkinReference;
uniform vec3 uSkinTone;
uniform float uSkinUndertone;
uniform float uFreckleAmount;
uniform float uFreckleSize;
uniform float uBeautyAmount;
uniform float uBeautyPlacement;
`;

function writeUniforms(uniforms: SkinUniforms, settings: SkinSettings): void {
  const tone = toneToLinear(settings.tone);
  uniforms.uSkinTone.value.set(tone[0], tone[1], tone[2]);
  uniforms.uSkinUndertone.value = undertoneWeight(settings.undertone);
  uniforms.uFreckleAmount.value = settings.freckleIntensity;
  uniforms.uFreckleSize.value = settings.freckleSize;
  const placed = settings.beautyPlacement !== 'none';
  uniforms.uBeautyAmount.value = placed ? settings.beautyIntensity : 0;
  uniforms.uBeautyPlacement.value = settings.beautyPlacement === 'chin' ? 1 : 0;
}

function createUniforms(settings: SkinSettings): SkinUniforms {
  const reference = paintedReferenceLinear();
  const uniforms: SkinUniforms = {
    uSkinReference: { value: new Vector3(reference[0], reference[1], reference[2]) },
    uSkinTone: { value: new Vector3() },
    uSkinUndertone: { value: 0 },
    uFreckleAmount: { value: 0 },
    uFreckleSize: { value: 0 },
    uBeautyAmount: { value: 0 },
    uBeautyPlacement: { value: 0 },
  };
  writeUniforms(uniforms, settings);
  return uniforms;
}

function installSkinShader(material: MeshStandardMaterial, settings: SkinSettings): void {
  const uniforms = createUniforms(settings);
  material.userData.skinUniforms = uniforms;
  material.userData.skinSettings = settings;
  const previous = material.onBeforeCompile;
  material.onBeforeCompile = (shader, renderer) => {
    previous.call(material, shader, renderer);
    const current = material.userData.skinSettings as SkinSettings;
    writeUniforms(uniforms, current);
    Object.assign(shader.uniforms, uniforms);
    if (!shader.fragmentShader.includes('#include <map_fragment>')) return;
    shader.fragmentShader = shader.fragmentShader.replace('void main() {', `${DECLARATIONS}\nvoid main() {`);
    shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>\n${FRAGMENT}`);
    shader.fragmentShader = shader.fragmentShader.replace(
      'vec3 outgoingLight = totalDiffuse + totalSpecular + totalEmissiveRadiance;',
      `float skinFacing = clamp(dot(normalize(normal), geometryViewDir), 0.0, 1.0);
float skinRim = pow(1.0 - skinFacing, 2.5);
vec3 outgoingLight = totalDiffuse + totalSpecular + totalEmissiveRadiance + uSkinTone * skinRim * 0.08;`,
    );
  };
  const previousKey = material.customProgramCacheKey.bind(material);
  material.customProgramCacheKey = () => `${previousKey()} skin-adjust-4`;
  material.needsUpdate = true;
  material.userData.skinShader = true;
}

function updateSkinMaterial(material: Material, settings: SkinSettings): void {
  if (!(material instanceof MeshStandardMaterial)) return;
  if (!materialReceivesSkin(material.name) || !material.map) return;
  material.userData.skinSettings = settings;
  if (!material.userData.skinShader) {
    installSkinShader(material, settings);
    return;
  }
  const uniforms = material.userData.skinUniforms as SkinUniforms | undefined;
  if (uniforms) writeUniforms(uniforms, settings);
}

/** Recolour the painted body map. Other materials are left untouched. No texture is created. */
export function applySkinAppearance(root: Object3D, settings: SkinSettings): void {
  root.traverse((object) => {
    const mesh = object as Mesh;
    if (!mesh.isMesh) return;
    const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const material of materials) updateSkinMaterial(material, settings);
  });
}
