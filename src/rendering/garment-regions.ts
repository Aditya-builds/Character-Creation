/**
 * Body-space cuts for shells built from the test character.
 * Y is up, Z is forward. Positions were measured on the exported body.
 */

export type BodyPoint = [number, number, number];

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

/**
 * Halter mini dress. A fitted bodice (waist to under the collarbone) with an open back
 * and a small keyhole, a choker collar at the neck, and a wraparound mid-thigh skirt with
 * side slits. The side-seam lace strip is a separate overlay, see inLaceStrip below.
 */

/** Small horizontal cutout on the upper chest, clearly above the bust and below the choker. */
export function inHalterKeyhole(point: BodyPoint): boolean {
  const [x, y, z] = point;
  return y >= 1.32 && y <= 1.365 && Math.abs(x) <= 0.045 && z > 0.045;
}

/** Fitted front and sides from the waist to the base of the neck. The back stays bare. */
export function inHalterBodice(point: BodyPoint): boolean {
  const [x, y, z] = point;
  const across = Math.abs(x);
  if (across > 0.185 || y < 1.0 || y > 1.41) return false;
  if (z < -0.02) return false;
  return !inHalterKeyhole(point);
}

/** High choker band that circles the neck, just below the jaw. */
export function inHalterChoker(point: BodyPoint): boolean {
  const [x, y, z] = point;
  return y >= 1.4 && y <= 1.432 && Math.abs(x) <= 0.065 && z >= -0.075 && z <= 0.085;
}

/** Vertical gap on the outer side of each thigh, from the hip to mid-thigh. */
export function inHalterSideSlit(point: BodyPoint): boolean {
  const [x, y, z] = point;
  const across = Math.abs(x);
  return y >= 0.6 && y <= 0.95 && across >= 0.09 && across <= 0.19 && Math.abs(z) <= 0.045;
}

/** Wraparound mid-thigh skirt, with the side slits left open. */
export function inHalterSkirt(point: BodyPoint): boolean {
  const [x, y] = point;
  const across = Math.abs(x);
  if (across > 0.19 || y < 0.58 || y > 1.0) return false;
  return !inHalterSideSlit(point);
}

/** Decorative lace-up strip along the side seam, bridging the bodice and the skirt slit. */
export function inHalterLaceStrip(point: BodyPoint): boolean {
  const [x, y, z] = point;
  const across = Math.abs(x);
  return y >= 0.74 && y <= 1.32 && across >= 0.09 && across <= 0.19 && Math.abs(z) <= 0.05;
}
