import type { PromptStatus } from "../value-objects/prompt-status.js";

export const agentTypes = [
  "writer",
  "evaluator",
  "source_discovery",
  "research",
  "fact_checker",
  "recorder",
  "prompt_improvement"
] as const;

export type AgentType = (typeof agentTypes)[number];

export type PromptVersionProps = {
  readonly id: string;
  readonly agentType: AgentType;
  readonly version: number;
  readonly content: string;
  readonly status: PromptStatus;
  readonly createdBy: string;
  readonly createdAt: Date;
  readonly activatedAt?: Date;
};

export class PromptVersion {
  private constructor(private readonly props: PromptVersionProps) {}

  static create(props: PromptVersionProps): PromptVersion {
    if (!agentTypes.includes(props.agentType)) {
      throw new Error(`Unknown agent type: ${props.agentType}`);
    }

    if (props.version < 1) {
      throw new RangeError("Prompt version must start at 1.");
    }

    if (props.content.trim().length === 0) {
      throw new Error("Prompt content cannot be empty.");
    }

    if (props.status === "active" && !props.activatedAt) {
      throw new Error("Active prompts must have an activation date.");
    }

    return new PromptVersion(props);
  }

  get id(): string {
    return this.props.id;
  }

  get agentType(): AgentType {
    return this.props.agentType;
  }

  get status(): PromptStatus {
    return this.props.status;
  }

  get content(): string {
    return this.props.content;
  }

  activate(activatedAt: Date): PromptVersion {
    return PromptVersion.create({
      ...this.props,
      status: "active",
      activatedAt
    });
  }

  archive(): PromptVersion {
    return PromptVersion.create({
      ...this.props,
      status: "archived"
    });
  }

  toJSON(): PromptVersionProps {
    return { ...this.props };
  }
}
