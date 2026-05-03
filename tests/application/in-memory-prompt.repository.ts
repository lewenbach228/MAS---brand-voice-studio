import type { PromptRepository } from "../../src/application/ports/prompt.repository.js";
import type { AgentType, PromptVersion } from "../../src/domain/entities/prompt-version.js";

export class InMemoryPromptRepository implements PromptRepository {
  private readonly prompts = new Map<string, PromptVersion>();

  async findById(id: string): Promise<PromptVersion | null> {
    return this.prompts.get(id) ?? null;
  }

  async findActiveByAgentType(agentType: AgentType): Promise<PromptVersion | null> {
    return this.findLatestMatching(agentType, "active");
  }

  async findLatestByAgentType(agentType: AgentType): Promise<PromptVersion | null> {
    return this.findLatestMatching(agentType);
  }

  async listRecent(limit: number): Promise<readonly PromptVersion[]> {
    return Array.from(this.prompts.values())
      .sort((a, b) => b.toJSON().createdAt.getTime() - a.toJSON().createdAt.getTime())
      .slice(0, limit);
  }

  async save(prompt: PromptVersion): Promise<void> {
    this.prompts.set(prompt.id, prompt);
  }

  async archiveActiveByAgentType(agentType: AgentType): Promise<void> {
    for (const prompt of this.prompts.values()) {
      if (prompt.agentType === agentType && prompt.status === "active") {
        this.prompts.set(prompt.id, prompt.archive());
      }
    }
  }

  private findLatestMatching(agentType: AgentType, status?: string): PromptVersion | null {
    const matches = Array.from(this.prompts.values())
      .filter((prompt) => prompt.agentType === agentType)
      .filter((prompt) => (status ? prompt.status === status : true))
      .sort((a, b) => b.toJSON().version - a.toJSON().version);

    return matches[0] ?? null;
  }
}
