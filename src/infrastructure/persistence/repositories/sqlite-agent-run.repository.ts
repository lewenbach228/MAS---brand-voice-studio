import type { AgentRunRepository } from "../../../application/ports/agent-run.repository.js";
import { AgentRun, type AgentRunProps, type AgentRunStatus, type AgentRunStep } from "../../../domain/entities/agent-run.js";
import type { SqliteDatabase } from "../database.js";

type AgentRunRow = {
  id: string;
  status: AgentRunStatus;
  topic: string;
  fact_check_enabled: number;
  max_revision_cycles: number;
  prompt_version_ids: string;
  steps: string;
  created_at: string;
  completed_at: string | null;
};

export class SqliteAgentRunRepository implements AgentRunRepository {
  constructor(private readonly db: SqliteDatabase) {}

  async findById(id: string): Promise<AgentRun | null> {
    const row = this.db.prepare("SELECT * FROM agent_runs WHERE id = ?").get(id) as AgentRunRow | undefined;
    return row ? toDomain(row) : null;
  }

  async listRecent(limit: number): Promise<readonly AgentRun[]> {
    const rows = this.db.prepare("SELECT * FROM agent_runs ORDER BY created_at DESC LIMIT ?").all(limit) as AgentRunRow[];
    return rows.map(toDomain);
  }

  async save(run: AgentRun): Promise<void> {
    const data = run.toJSON();

    this.db
      .prepare(
        `
          INSERT INTO agent_runs (
            id,
            status,
            topic,
            fact_check_enabled,
            max_revision_cycles,
            prompt_version_ids,
            steps,
            created_at,
            completed_at
          )
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
          ON CONFLICT(id) DO UPDATE SET
            status = excluded.status,
            steps = excluded.steps,
            completed_at = excluded.completed_at
        `
      )
      .run(
        data.id,
        data.status,
        data.topic,
        data.factCheckEnabled ? 1 : 0,
        data.maxRevisionCycles,
        JSON.stringify(data.promptVersionIds),
        JSON.stringify(data.steps),
        data.createdAt.toISOString(),
        data.completedAt?.toISOString() ?? null
      );
  }
}

function toDomain(row: AgentRunRow): AgentRun {
  const props: AgentRunProps = {
    id: row.id,
    status: row.status,
    topic: row.topic,
    factCheckEnabled: row.fact_check_enabled === 1,
    maxRevisionCycles: row.max_revision_cycles,
    promptVersionIds: JSON.parse(row.prompt_version_ids) as string[],
    steps: JSON.parse(row.steps) as AgentRunStep[],
    createdAt: new Date(row.created_at),
    completedAt: row.completed_at ? new Date(row.completed_at) : undefined
  };

  return AgentRun.create(props);
}
