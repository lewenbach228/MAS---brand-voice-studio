export type ResearchFact = {
  readonly claim: string;
  readonly sourceIds: readonly string[];
  readonly sourceUrls: readonly string[];
  readonly confidence: number;
};

export type ResearchConflict = {
  readonly claim: string;
  readonly sourceUrls: readonly string[];
  readonly explanation: string;
};

export type ResearchPacketProps = {
  readonly id: string;
  readonly runId: string;
  readonly topic: string;
  readonly facts: readonly ResearchFact[];
  readonly conflicts: readonly ResearchConflict[];
  readonly unknowns: readonly string[];
  readonly retrievedAt: Date;
};

export class ResearchPacket {
  private constructor(private readonly props: ResearchPacketProps) {}

  static create(props: ResearchPacketProps): ResearchPacket {
    if (props.topic.trim().length === 0) {
      throw new Error("Research topic cannot be empty.");
    }

    for (const fact of props.facts) {
      if (fact.claim.trim().length === 0) {
        throw new Error("Research facts cannot contain empty claims.");
      }

      if (fact.sourceUrls.length === 0) {
        throw new Error("Research facts must reference at least one source URL.");
      }

      if (!Number.isFinite(fact.confidence) || fact.confidence < 0 || fact.confidence > 1) {
        throw new RangeError("Research fact confidence must be between 0 and 1.");
      }
    }

    return new ResearchPacket(props);
  }

  get id(): string {
    return this.props.id;
  }

  toJSON(): ResearchPacketProps {
    return { ...this.props };
  }
}
