/**
 * Body-space cuts for shells built from the test character.
 * Y is up, Z is forward. Positions were measured on the exported body.
 */

export type BodyPoint = [number, number, number];

function sleeve(x: number, y: number): boolean {
  const across = Math.abs(x);
  return y >= 0.82 && y <= 1.38 && across >= 0.16 && across <= 0.52;
}

export function inTee(point: BodyPoint): boolean {
  const [x, y] = point;
  const torso = y >= 0.98 && y <= 1.38 && Math.abs(x) <= 0.22;
  return torso || sleeve(x, y);
}

export function inTrousers(point: BodyPoint): boolean {
  const [x, y] = point;
  return y >= 0.06 && y <= 1.05 && Math.abs(x) <= 0.32;
}

export function inDress(point: BodyPoint): boolean {
  const [x, y] = point;
  const skirt = y >= 0.45 && y <= 1.38 && Math.abs(x) <= 0.28;
  return skirt || sleeve(x, y);
}

/** Back of the head, where the short card cap does not reach. */
export function inScalpCap(point: BodyPoint): boolean {
  const [x, y, z] = point;
  return y >= 1.48 && y <= 1.67 && z <= 0.02 && Math.abs(x) <= 0.1;
}

/** Hair around the head, with the face left open. */
export function inBob(point: BodyPoint): boolean {
  const [x, y, z] = point;
  if (y < 1.38 || y > 1.67 || Math.abs(x) > 0.12) return false;
  const face = z > 0.07 && Math.abs(x) < 0.065 && y < 1.6;
  return !face;
}

/** Bob plus a sheet down the back, stopping above the hips so it stays one piece. */
export function inLongHair(point: BodyPoint): boolean {
  if (inBob(point)) return true;
  const [x, y, z] = point;
  return z < -0.03 && y >= 1.12 && y < 1.45 && Math.abs(x) < 0.08;
}

export function styleUsesCards(style: 'short' | 'bob' | 'long'): boolean {
  return style === 'short';
}

/** Chest band, front cups, and shoulder straps. Arms are outside across = 0.16. */
export function inBra(point: BodyPoint): boolean {
  const [x, y, z] = point;
  const across = Math.abs(x);
  if (across > 0.155) return false;
  const band = y >= 1.06 && y <= 1.15;
  const cup = y >= 1.1 && y <= 1.3 && z > 0.0;
  const strap = y >= 1.24 && y <= 1.4 && across >= 0.045 && across <= 0.12 && z > -0.02;
  return band || cup || strap;
}

/** Briefs from the high hip through a narrow gusset, leaving the waist bare. */
export function inBriefs(point: BodyPoint): boolean {
  const [x, y] = point;
  const across = Math.abs(x);
  if (across > 0.15 || y > 1.02 || y < 0.74) return false;
  if (y >= 0.9) return true;
  if (y >= 0.82) return across <= 0.13;
  if (y >= 0.76) return across <= 0.08;
  return across <= 0.045;
}
