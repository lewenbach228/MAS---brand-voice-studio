export class ConfidenceScore {
  private constructor(public readonly value: number) {}

  static create(value: number): ConfidenceScore {
    if (!Number.isFinite(value) || value < 0 || value > 1) {
      throw new RangeError("Confidence score must be a number between 0 and 1.");
    }

    return new ConfidenceScore(value);
  }
}
