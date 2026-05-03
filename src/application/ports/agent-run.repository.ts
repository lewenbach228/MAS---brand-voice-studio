import type { AgentRun } from "../../domain/entities/agent-run.js";

export interface AgentRunRepository {
  findById(id: string): Promise<AgentRun | null>;
  listRecent(limit: number): Promise<readonly AgentRun[]>;
  save(run: AgentRun): Promise<void>;
}
