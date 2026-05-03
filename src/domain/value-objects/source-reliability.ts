export class SourceReliability {
  private constructor(public readonly value: number) {}

  static create(value: number): SourceReliability {
    if (!Number.isFinite(value) || value < 0 || value > 10) {
      throw new RangeError("Source reliability must be a number between 0 and 10.");
    }

    return new SourceReliability(value);
  }
}
