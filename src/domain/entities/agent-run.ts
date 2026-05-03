export const agentRunStatuses = [
  "queued",
  "running",
  "approved",
  "needs_revision",
  "needs_human_review",
  "failed",
  "cancelled"
] as const;

export type AgentRunStatus = (typeof agentRunStatuses)[number];

export type AgentRunStepStatus = "completed" | "skipped" | "failed";

export type AgentRunStep = {
  readonly name: string;
  readonly status: AgentRunStepStatus;
  readonly outputId?: string;
  readonly durationMs: number;
  readonly message?: string;
};

export type AgentRunProps = {
  readonly id: string;
  readonly status: AgentRunStatus;
  readonly topic: string;
  readonly factCheckEnabled: boolean;
  readonly maxRevisionCycles: number;
  readonly promptVersionIds: readonly string[];
  readonly steps: readonly AgentRunStep[];
  readonly createdAt: Date;
  readonly completedAt?: Date;
};

export class AgentRun {
  private constructor(private readonly props: AgentRunProps) {}

  static create(props: AgentRunProps): AgentRun {
    if (props.promptVersionIds.length === 0) {
      throw new Error("Agent runs must reference at least one prompt version.");
    }

    if (props.topic.trim().length === 0) {
      throw new Error("Agent run topic cannot be empty.");
    }

    return new AgentRun(props);
  }

  get id(): string {
    return this.props.id;
  }

  get status(): AgentRunStatus {
    return this.props.status;
  }

  addStep(step: AgentRunStep): AgentRun {
    return AgentRun.create({
      ...this.props,
      steps: [...this.props.steps, step]
    });
  }

  withTopic(topic: string): AgentRun {
    return AgentRun.create({
      ...this.props,
      topic
    });
  }

  complete(status: AgentRunStatus, completedAt: Date): AgentRun {
    return AgentRun.create({
      ...this.props,
      status,
      completedAt
    });
  }

  toJSON(): AgentRunProps {
    return { ...this.props };
  }
}
