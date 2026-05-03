import type { PromptRepository } from "../../../application/ports/prompt.repository.js";
import { PromptVersion, type AgentType } from "../../../domain/entities/prompt-version.js";
import type { PromptStatus } from "../../../domain/value-objects/prompt-status.js";
import type { SqliteDatabase } from "../database.js";

type PromptVersionRow = {
  id: string;
  agent_type: string;
  version: number;
  content: string;
  status: string;
  created_by: string;
  created_at: string;
  activated_at: string | null;
};

export class SqlitePromptRepository implements PromptRepository {
  constructor(private readonly db: SqliteDatabase) {}

  async findById(id: string): Promise<PromptVersion | null> {
    const row = this.db
      .prepare("SELECT * FROM prompt_versions WHERE id = ?")
      .get(id) as PromptVersionRow | undefined;

    return row ? toDomain(row) : null;
  }

  async findActiveByAgentType(agentType: AgentType): Promise<PromptVersion | null> {
    const row = this.db
      .prepare(
        "SELECT * FROM prompt_versions WHERE agent_type = ? AND status = 'active' ORDER BY version DESC LIMIT 1"
      )
      .get(agentType) as PromptVersionRow | undefined;

    return row ? toDomain(row) : null;
  }

  async findLatestByAgentType(agentType: AgentType): Promise<PromptVersion | null> {
    const row = this.db
      .prepare("SELECT * FROM prompt_versions WHERE agent_type = ? ORDER BY version DESC LIMIT 1")
      .get(agentType) as PromptVersionRow | undefined;

    return row ? toDomain(row) : null;
  }

  async listRecent(limit: number): Promise<readonly PromptVersion[]> {
    const rows = this.db
      .prepare("SELECT * FROM prompt_versions ORDER BY created_at DESC LIMIT ?")
      .all(limit) as PromptVersionRow[];

    return rows.map(toDomain);
  }

  async save(prompt: PromptVersion): Promise<void> {
    const data = prompt.toJSON();

    this.db
      .prepare(
        `
          INSERT INTO prompt_versions (
            id,
            agent_type,
            version,
            content,
            status,
            created_by,
            created_at,
            activated_at
          )
          VALUES (?, ?, ?, ?, ?, ?, ?, ?)
          ON CONFLICT(id) DO UPDATE SET
            content = excluded.content,
            status = excluded.status,
            activated_at = excluded.activated_at
        `
      )
      .run(
        data.id,
        data.agentType,
        data.version,
        data.content,
        data.status,
        data.createdBy,
        data.createdAt.toISOString(),
        data.activatedAt?.toISOString() ?? null
      );
  }

  async archiveActiveByAgentType(agentType: AgentType): Promise<void> {
    this.db
      .prepare("UPDATE prompt_versions SET status = 'archived' WHERE agent_type = ? AND status = 'active'")
      .run(agentType);
  }
}

function toDomain(row: PromptVersionRow): PromptVersion {
  return PromptVersion.create({
    id: row.id,
    agentType: row.agent_type as AgentType,
    version: row.version,
    content: row.content,
    status: row.status as PromptStatus,
    createdBy: row.created_by,
    createdAt: new Date(row.created_at),
    activatedAt: row.activated_at ? new Date(row.activated_at) : undefined
  });
}
