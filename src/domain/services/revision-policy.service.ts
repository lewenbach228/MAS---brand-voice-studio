export type RevisionPolicy = {
  readonly maxRevisionCycles: number;
};

export function canRequestRevision(currentRevisionCycle: number, policy: RevisionPolicy): boolean {
  if (!Number.isInteger(currentRevisionCycle) || currentRevisionCycle < 0) {
    throw new RangeError("Current revision cycle must be a positive integer or zero.");
  }

  return currentRevisionCycle < policy.maxRevisionCycles;
}
