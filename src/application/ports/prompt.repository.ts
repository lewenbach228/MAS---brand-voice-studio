import type { AgentType, PromptVersion } from "../../domain/entities/prompt-version.js";

export interface PromptRepository {
  findById(id: string): Promise<PromptVersion | null>;
  findActiveByAgentType(agentType: AgentType): Promise<PromptVersion | null>;
  findLatestByAgentType(agentType: AgentType): Promise<PromptVersion | null>;
  listRecent(limit: number): Promise<readonly PromptVersion[]>;
  save(prompt: PromptVersion): Promise<void>;
  archiveActiveByAgentType(agentType: AgentType): Promise<void>;
}
