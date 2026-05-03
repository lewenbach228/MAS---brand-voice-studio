import type { AgentType } from "./prompt-version.js";

export type PromptImprovementStatus = "pending" | "accepted" | "rejected" | "archived";

export type PromptImprovementSuggestionProps = {
  readonly id: string;
  readonly agentType: AgentType;
  readonly targetPromptVersionId?: string;
  readonly resultPromptVersionId?: string;
  readonly status: PromptImprovementStatus;
  readonly title: string;
  readonly rationale: string;
  readonly proposedChange: string;
  readonly expectedImpact: string;
  readonly evidenceIds: readonly string[];
  readonly createdAt: Date;
  readonly reviewedAt?: Date;
};

export class PromptImprovementSuggestion {
  private constructor(private readonly props: PromptImprovementSuggestionProps) {}

  static create(props: PromptImprovementSuggestionProps): PromptImprovementSuggestion {
    if (props.title.trim().length === 0) {
      throw new Error("Prompt improvement title cannot be empty.");
    }

    if (props.rationale.trim().length === 0) {
      throw new Error("Prompt improvement rationale cannot be empty.");
    }

    if (props.proposedChange.trim().length === 0) {
      throw new Error("Prompt improvement proposed change cannot be empty.");
    }

    if (props.evidenceIds.length === 0) {
      throw new Error("Prompt improvement suggestions must reference evidence.");
    }

    return new PromptImprovementSuggestion(props);
  }

  get id(): string {
    return this.props.id;
  }

  accept(reviewedAt: Date): PromptImprovementSuggestion {
    return PromptImprovementSuggestion.create({
      ...this.props,
      status: "accepted",
      reviewedAt
    });
  }

  reject(reviewedAt: Date): PromptImprovementSuggestion {
    return PromptImprovementSuggestion.create({
      ...this.props,
      status: "rejected",
      reviewedAt
    });
  }

  archive(reviewedAt: Date): PromptImprovementSuggestion {
    return PromptImprovementSuggestion.create({
      ...this.props,
      status: "archived",
      reviewedAt
    });
  }

  linkResultPromptVersion(resultPromptVersionId: string, reviewedAt: Date): PromptImprovementSuggestion {
    return PromptImprovementSuggestion.create({
      ...this.props,
      status: "accepted",
      resultPromptVersionId,
      reviewedAt
    });
  }

  toJSON(): PromptImprovementSuggestionProps {
    return { ...this.props };
  }
}
