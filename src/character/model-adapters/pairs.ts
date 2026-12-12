/**
 * One slider drives a decrease target below neutral and an increase target above it.
 * The two sides are never active together.
 */
export function pairWeights(value: number, neutral = 0.5): { decrease: number; increase: number } {
  if (!Number.isFinite(value) || !Number.isFinite(neutral) || neutral <= 0 || neutral >= 1) {
    return { decrease: 0, increase: 0 };
  }
  const clamped = Math.min(1, Math.max(0, value));
  if (clamped > neutral) return { decrease: 0, increase: (clamped - neutral) / (1 - neutral) };
  if (clamped < neutral) return { decrease: (neutral - clamped) / neutral, increase: 0 };
  return { decrease: 0, increase: 0 };
}

/** Read a slider position back from the two sides. If both are set, the stronger side wins. */
export function valueFromPair(decrease: number, increase: number, neutral = 0.5): number {
  const down = Number.isFinite(decrease) ? Math.min(1, Math.max(0, decrease)) : 0;
  const up = Number.isFinite(increase) ? Math.min(1, Math.max(0, increase)) : 0;
  if (up > down) return neutral + up * (1 - neutral);
  if (down > up) return neutral - down * neutral;
  return neutral;
}
