export type MemoryRecordType = "operational" | "strategic";

export type MemoryRecordProps = {
  readonly id: string;
  readonly type: MemoryRecordType;
  readonly runId?: string;
  readonly title: string;
  readonly summary: string;
  readonly observations: readonly string[];
  readonly recommendations: readonly string[];
  readonly evidenceIds: readonly string[];
  readonly createdAt: Date;
};

export class MemoryRecord {
  private constructor(private readonly props: MemoryRecordProps) {}

  static create(props: MemoryRecordProps): MemoryRecord {
    if (props.title.trim().length === 0) {
      throw new Error("Memory title cannot be empty.");
    }

    if (props.summary.trim().length === 0) {
      throw new Error("Memory summary cannot be empty.");
    }

    if (props.type === "operational" && !props.runId) {
      throw new Error("Operational memories must reference a run.");
    }

    return new MemoryRecord(props);
  }

  get id(): string {
    return this.props.id;
  }

  toJSON(): MemoryRecordProps {
    return { ...this.props };
  }
}
