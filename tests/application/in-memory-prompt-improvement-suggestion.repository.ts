import type { PromptImprovementSuggestionRepository } from "../../src/application/ports/prompt-improvement-suggestion.repository.js";
import type {
  PromptImprovementStatus,
  PromptImprovementSuggestion
} from "../../src/domain/entities/prompt-improvement-suggestion.js";

export class InMemoryPromptImprovementSuggestionRepository implements PromptImprovementSuggestionRepository {
  private readonly suggestions = new Map<string, PromptImprovementSuggestion>();

  async findById(id: string): Promise<PromptImprovementSuggestion | null> {
    return this.suggestions.get(id) ?? null;
  }

  async listByStatus(
    status: PromptImprovementStatus,
    limit: number
  ): Promise<readonly PromptImprovementSuggestion[]> {
    return Array.from(this.suggestions.values())
      .filter((suggestion) => suggestion.toJSON().status === status)
      .slice(0, limit);
  }

  async listRecent(limit: number): Promise<readonly PromptImprovementSuggestion[]> {
    return Array.from(this.suggestions.values()).slice(0, limit);
  }

  async save(suggestion: PromptImprovementSuggestion): Promise<void> {
    this.suggestions.set(suggestion.id, suggestion);
  }
}
