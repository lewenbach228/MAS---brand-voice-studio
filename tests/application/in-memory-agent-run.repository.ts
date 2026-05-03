import type { AgentRunRepository } from "../../src/application/ports/agent-run.repository.js";
import type { AgentRun } from "../../src/domain/entities/agent-run.js";

export class InMemoryAgentRunRepository implements AgentRunRepository {
  private readonly runs = new Map<string, AgentRun>();

  async findById(id: string): Promise<AgentRun | null> {
    return this.runs.get(id) ?? null;
  }

  async listRecent(limit: number): Promise<readonly AgentRun[]> {
    return Array.from(this.runs.values())
      .sort((a, b) => b.toJSON().createdAt.getTime() - a.toJSON().createdAt.getTime())
      .slice(0, limit);
  }

  async save(run: AgentRun): Promise<void> {
    this.runs.set(run.id, run);
  }
}
