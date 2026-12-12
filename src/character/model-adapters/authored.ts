/**
 * The two MakeHuman macro keys are part of the exported body, not sculpt sliders.
 * Character reset puts every other morph back to zero and restores these keys.
 */
export function isAuthoredMacro(name: string): boolean {
  return name.startsWith('$md');
}

export function influenceAfterCharacterReset(name: string, authoredWeight: number): number {
  if (!isAuthoredMacro(name)) return 0;
  if (!Number.isFinite(authoredWeight)) return 0;
  return Math.min(1, Math.max(0, authoredWeight));
}
