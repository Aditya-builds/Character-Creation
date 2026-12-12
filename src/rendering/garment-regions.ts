/**
 * Body-space cuts for shells built from the test character.
 * Y is up, Z is forward. Positions were measured on the exported body.
 */
import { axisPlane, slantPlane, type ConvexRegion } from './shell-clip';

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

/**
 * Plane regions for `buildClippedShell`. Each region is a convex piece (a list of
 * half-spaces ANDed together); a garment with several separate pieces (a bra's band,
 * cups, and straps) returns a union, one convex piece per array entry. Clipping the
 * body's triangles against these planes gives a mathematically straight hem or seam,
 * instead of the jagged edge a whole-triangle region test leaves at mesh resolution.
 */

const X = 0 as const;
const Y = 1 as const;
const Z = 2 as const;

/** Chest band (a full ring), front cups, and two shoulder straps. */
export function braRegions(): ConvexRegion[] {
  const left = axisPlane(X, -0.155, true);
  const right = axisPlane(X, 0.155, false);
  const band: ConvexRegion = [axisPlane(Y, 1.06, true), axisPlane(Y, 1.15, false), left, right];
  const cup: ConvexRegion = [axisPlane(Y, 1.1, true), axisPlane(Y, 1.3, false), left, right, axisPlane(Z, 0.0, true)];
  const strapRight: ConvexRegion = [
    axisPlane(Y, 1.24, true),
    axisPlane(Y, 1.4, false),
    axisPlane(X, 0.045, true),
    axisPlane(X, 0.12, false),
    axisPlane(Z, -0.02, true),
  ];
  const strapLeft: ConvexRegion = [
    axisPlane(Y, 1.24, true),
    axisPlane(Y, 1.4, false),
    axisPlane(X, -0.12, true),
    axisPlane(X, -0.045, false),
    axisPlane(Z, -0.02, true),
  ];
  return [band, cup, strapRight, strapLeft];
}

/**
 * A single wedge from the hip down through a narrow gusset. The sides taper on a slanted
 * plane (linear in y) instead of several stacked bands, so the taper itself is smooth.
 */
export function briefsRegions(): ConvexRegion[] {
  const slope = 0.545;
  const intercept = -0.3955;
  const right = slantPlane([1, -slope, 0], -intercept);
  const left = slantPlane([-1, -slope, 0], -intercept);
  return [[axisPlane(Y, 0.72, true), axisPlane(Y, 1.02, false), right, left]];
}

/** Fitted front and sides from the waist to the base of the neck. The back stays bare. */
export function bodiceRegions(): ConvexRegion[] {
  return [[axisPlane(Y, 1.0, true), axisPlane(Y, 1.41, false), axisPlane(X, -0.185, true), axisPlane(X, 0.185, false), axisPlane(Z, -0.02, true)]];
}

/** High choker band circling the neck, just below the jaw. */
export function chokerRegions(): ConvexRegion[] {
  return [[axisPlane(Y, 1.4, true), axisPlane(Y, 1.432, false)]];
}

/** Normalised bounding box of the bodice region, for mapping a precise UV onto it. */
export const BODICE_BOUNDS = { minX: -0.185, maxX: 0.185, minY: 1.0, maxY: 1.41 };

/** Small horizontal cutout on the upper chest, in bodice-normalised UV (0-1). */
export const KEYHOLE_UV = { minU: 0.378, maxU: 0.622, minV: 0.78, maxV: 0.89 };
