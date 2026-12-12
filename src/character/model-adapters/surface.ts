/** A loaded model's morph channels. Implementations may wrap Three.js; this type does not. */
export type MorphSurface = {
  has(name: string): boolean;
  get(name: string): number;
  set(name: string, value: number): void;
};
