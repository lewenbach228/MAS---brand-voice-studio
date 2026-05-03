export class AgentScore {
  private constructor(public readonly value: number) {}

  static create(value: number): AgentScore {
    if (!Number.isFinite(value) || value < 0 || value > 10) {
      throw new RangeError("Agent score must be a number between 0 and 10.");
    }

    return new AgentScore(value);
  }

  isAtLeast(minimum: AgentScore): boolean {
    return this.value >= minimum.value;
  }
}
