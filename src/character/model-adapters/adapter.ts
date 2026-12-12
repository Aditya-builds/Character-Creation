import { SCULPT_PARAMETER_IDS, SCULPT_PARAMETERS, type SculptParameterId } from '../specification/parameters';
import type { CharacterSpecification } from '../specification/document';
import { pairWeights, valueFromPair } from './pairs';
import type { MorphSurface } from './surface';

export type MorphPair = {
  decrease: readonly string[];
  increase: readonly string[];
};

export type ParameterApplyResult = {
  id: SculptParameterId;
  applied: boolean;
  reason: string | null;
};

export type ApplyResult = {
  applied: SculptParameterId[];
  unavailable: { id: SculptParameterId; reason: string }[];
};

export type ModelAdapter = {
  id: string;
  label: string;
  mapping(id: SculptParameterId): MorphPair | null;
  targetNames(): string[];
  applyParameter(surface: MorphSurface, id: SculptParameterId, value: number): ParameterApplyResult;
  applyAll(surface: MorphSurface, specification: CharacterSpecification): ApplyResult;
  readParameter(surface: MorphSurface, id: SculptParameterId): number | null;
  applyNeutral(surface: MorphSurface, specification: CharacterSpecification): ApplyResult;
};

export function describeSupport(
  adapter: ModelAdapter,
  surface: MorphSurface | null,
  id: SculptParameterId,
): { available: boolean; reason: string | null } {
  if (SCULPT_PARAMETERS[id].direct) return { available: true, reason: null };
  const pair = adapter.mapping(id);
  if (!pair) return { available: false, reason: 'This model has no morph mapping for this control.' };
  if (!surface) return { available: false, reason: 'The character is still loading.' };
  if (!targetsPresent(surface, pair)) {
    return { available: false, reason: 'The loaded model does not include these morph targets.' };
  }
  return { available: true, reason: null };
}

export function pairNames(pair: MorphPair): string[] {
  return [...pair.decrease, ...pair.increase];
}

export function targetsPresent(surface: MorphSurface, pair: MorphPair): boolean {
  return pairNames(pair).every((name) => surface.has(name));
}

function writePair(surface: MorphSurface, pair: MorphPair, value: number): void {
  const weights = pairWeights(value);
  for (const name of pair.decrease) surface.set(name, weights.decrease);
  for (const name of pair.increase) surface.set(name, weights.increase);
}

export function createAdapter(
  id: string,
  label: string,
  mappings: Partial<Record<SculptParameterId, MorphPair>>,
  unsupportedReason: string,
): ModelAdapter {
  const mapping = (parameterId: SculptParameterId): MorphPair | null => mappings[parameterId] ?? null;

  const applyParameter = (surface: MorphSurface, parameterId: SculptParameterId, value: number): ParameterApplyResult => {
    const pair = mapping(parameterId);
    if (!pair) return { id: parameterId, applied: false, reason: unsupportedReason };
    if (!targetsPresent(surface, pair)) {
      return { id: parameterId, applied: false, reason: 'The loaded model does not include these morph targets.' };
    }
    writePair(surface, pair, value);
    return { id: parameterId, applied: true, reason: null };
  };

  const applyAll = (surface: MorphSurface, specification: CharacterSpecification): ApplyResult => {
    const applied: SculptParameterId[] = [];
    const unavailable: { id: SculptParameterId; reason: string }[] = [];
    for (const parameterId of SCULPT_PARAMETER_IDS) {
      const result = applyParameter(surface, parameterId, specification.sculpt[parameterId]);
      if (result.applied) applied.push(parameterId);
      else if (result.reason) unavailable.push({ id: parameterId, reason: result.reason });
    }
    return { applied, unavailable };
  };

  return {
    id,
    label,
    mapping,
    targetNames() {
      const names: string[] = [];
      for (const parameterId of SCULPT_PARAMETER_IDS) {
        const pair = mapping(parameterId);
        if (pair) names.push(...pairNames(pair));
      }
      return names;
    },
    applyParameter,
    applyAll,
    readParameter(surface, parameterId) {
      const pair = mapping(parameterId);
      if (!pair || !targetsPresent(surface, pair)) return null;
      const decrease = pair.decrease.reduce((max, name) => Math.max(max, surface.get(name)), 0);
      const increase = pair.increase.reduce((max, name) => Math.max(max, surface.get(name)), 0);
      return valueFromPair(decrease, increase);
    },
    applyNeutral(surface, specification) {
      const neutral = { ...specification, sculpt: { ...specification.sculpt } };
      for (const parameterId of SCULPT_PARAMETER_IDS) neutral.sculpt[parameterId] = SCULPT_PARAMETERS[parameterId].neutral;
      return applyAll(surface, neutral);
    },
  };
}
