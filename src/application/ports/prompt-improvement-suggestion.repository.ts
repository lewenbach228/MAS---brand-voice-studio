import type {
  PromptImprovementStatus,
  PromptImprovementSuggestion
} from "../../domain/entities/prompt-improvement-suggestion.js";

export interface PromptImprovementSuggestionRepository {
  findById(id: string): Promise<PromptImprovementSuggestion | null>;
  listByStatus(status: PromptImprovementStatus, limit: number): Promise<readonly PromptImprovementSuggestion[]>;
  listRecent(limit: number): Promise<readonly PromptImprovementSuggestion[]>;
  save(suggestion: PromptImprovementSuggestion): Promise<void>;
}
