import { agentTypes, type AgentType } from "./prompt-version.js";

export type EditorialConfigStatus = "active" | "archived";

export type EditorialConfigProps = {
  readonly id: string;
  readonly name: string;
  readonly status: EditorialConfigStatus;
  readonly editorialPrompt: string;
  readonly defaultTopics: readonly string[];
  readonly discoveryEnabled: boolean;
  readonly maxSourceSuggestions: number;
  readonly defaultSourceScrapeArticleLimit: number;
  readonly factCheckEnabled: boolean;
  readonly maxRevisionCycles: number;
  readonly maxSources: number;
  readonly minimumAcceptanceScore: number;
  readonly humanReviewScoreThreshold: number;
  readonly promptImprovementEnabled: boolean;
  readonly promptImprovementAgentTypes: readonly AgentType[];
  readonly promptImprovementMemoryLimit: number;
  readonly promptImprovementEvaluationLimit: number;
  readonly autoApplyPromptImprovements: boolean;
  readonly createdAt: Date;
  readonly updatedAt: Date;
  readonly activatedAt?: Date;
};

export class EditorialConfig {
  private constructor(private readonly props: EditorialConfigProps) {}

  static create(props: EditorialConfigProps): EditorialConfig {
    if (props.name.trim().length === 0) {
      throw new Error("Editorial config name cannot be empty.");
    }

    if (props.editorialPrompt.trim().length === 0) {
      throw new Error("Editorial config editorial prompt cannot be empty.");
    }

    if (props.defaultTopics.length === 0) {
      throw new Error("Editorial config must define at least one topic.");
    }

    if (props.maxSourceSuggestions < 1) {
      throw new RangeError("Editorial config maxSourceSuggestions must be positive.");
    }

    if (props.defaultSourceScrapeArticleLimit < 1) {
      throw new RangeError("Editorial config defaultSourceScrapeArticleLimit must be positive.");
    }

    if (props.maxRevisionCycles < 1) {
      throw new RangeError("Editorial config maxRevisionCycles must be positive.");
    }

    if (props.maxSources < 1) {
      throw new RangeError("Editorial config maxSources must be positive.");
    }

    if (props.minimumAcceptanceScore < 0 || props.minimumAcceptanceScore > 10) {
      throw new RangeError("Editorial config minimumAcceptanceScore must be between 0 and 10.");
    }

    if (props.humanReviewScoreThreshold < 0 || props.humanReviewScoreThreshold > 10) {
      throw new RangeError("Editorial config humanReviewScoreThreshold must be between 0 and 10.");
    }

    if (props.promptImprovementMemoryLimit < 1 || props.promptImprovementEvaluationLimit < 1) {
      throw new RangeError("Editorial config prompt improvement limits must be positive.");
    }

    for (const agentType of props.promptImprovementAgentTypes) {
      if (!agentTypes.includes(agentType)) {
        throw new Error(`Unknown prompt improvement agent type: ${agentType}`);
      }
    }

    if (props.status === "active" && !props.activatedAt) {
      throw new Error("Active editorial config must have an activation date.");
    }

    return new EditorialConfig({
      ...props,
      defaultTopics: [...new Set(props.defaultTopics.map((topic) => topic.trim()).filter(Boolean))],
      promptImprovementAgentTypes: [...new Set(props.promptImprovementAgentTypes)]
    });
  }

  get id(): string {
    return this.props.id;
  }

  get defaultTopics(): readonly string[] {
    return this.props.defaultTopics;
  }

  get maxSourceSuggestions(): number {
    return this.props.maxSourceSuggestions;
  }

  get discoveryEnabled(): boolean {
    return this.props.discoveryEnabled;
  }

  get factCheckEnabled(): boolean {
    return this.props.factCheckEnabled;
  }

  get maxRevisionCycles(): number {
    return this.props.maxRevisionCycles;
  }

  get maxSources(): number {
    return this.props.maxSources;
  }

  get minimumAcceptanceScore(): number {
    return this.props.minimumAcceptanceScore;
  }

  get humanReviewScoreThreshold(): number {
    return this.props.humanReviewScoreThreshold;
  }

  get promptImprovementEnabled(): boolean {
    return this.props.promptImprovementEnabled;
  }

  get promptImprovementAgentTypes(): readonly AgentType[] {
    return this.props.promptImprovementAgentTypes;
  }

  get promptImprovementMemoryLimit(): number {
    return this.props.promptImprovementMemoryLimit;
  }

  get promptImprovementEvaluationLimit(): number {
    return this.props.promptImprovementEvaluationLimit;
  }

  get defaultSourceScrapeArticleLimit(): number {
    return this.props.defaultSourceScrapeArticleLimit;
  }

  archive(updatedAt: Date): EditorialConfig {
    return EditorialConfig.create({
      ...this.props,
      status: "archived",
      updatedAt
    });
  }

  toJSON(): EditorialConfigProps {
    return { ...this.props };
  }
}
