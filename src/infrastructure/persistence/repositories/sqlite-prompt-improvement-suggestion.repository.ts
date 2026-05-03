import type { PromptImprovementSuggestionRepository } from "../../../application/ports/prompt-improvement-suggestion.repository.js";
import {
  PromptImprovementSuggestion,
  type PromptImprovementStatus,
  type PromptImprovementSuggestionProps
} from "../../../domain/entities/prompt-improvement-suggestion.js";
import type { AgentType } from "../../../domain/entities/prompt-version.js";
import type { SqliteDatabase } from "../database.js";

type PromptImprovementSuggestionRow = {
  id: string;
  agent_type: AgentType;
  target_prompt_version_id: string | null;
  result_prompt_version_id: string | null;
  status: PromptImprovementStatus;
  title: string;
  rationale: string;
  proposed_change: string;
  expected_impact: string;
  evidence_ids: string;
  created_at: string;
  reviewed_at: string | null;
};

export class SqlitePromptImprovementSuggestionRepository implements PromptImprovementSuggestionRepository {
  constructor(private readonly db: SqliteDatabase) {}

  async findById(id: string): Promise<PromptImprovementSuggestion | null> {
    const row = this.db.prepare("SELECT * FROM prompt_improvement_suggestions WHERE id = ?").get(id) as
      | PromptImprovementSuggestionRow
      | undefined;

    return row ? toDomain(row) : null;
  }

  async listByStatus(
    status: PromptImprovementStatus,
    limit: number
  ): Promise<readonly PromptImprovementSuggestion[]> {
    const rows = this.db
      .prepare("SELECT * FROM prompt_improvement_suggestions WHERE status = ? ORDER BY created_at DESC LIMIT ?")
      .all(status, limit) as PromptImprovementSuggestionRow[];

    return rows.map(toDomain);
  }

  async listRecent(limit: number): Promise<readonly PromptImprovementSuggestion[]> {
    const rows = this.db
      .prepare("SELECT * FROM prompt_improvement_suggestions ORDER BY created_at DESC LIMIT ?")
      .all(limit) as PromptImprovementSuggestionRow[];

    return rows.map(toDomain);
  }

  async save(suggestion: PromptImprovementSuggestion): Promise<void> {
    const data = suggestion.toJSON();

    this.db
      .prepare(
        `
          INSERT INTO prompt_improvement_suggestions (
            id,
            agent_type,
            target_prompt_version_id,
            result_prompt_version_id,
            status,
            title,
            rationale,
            proposed_change,
            expected_impact,
            evidence_ids,
            created_at,
            reviewed_at
          )
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          ON CONFLICT(id) DO UPDATE SET
            status = excluded.status,
            reviewed_at = excluded.reviewed_at,
            result_prompt_version_id = excluded.result_prompt_version_id
        `
      )
      .run(
        data.id,
        data.agentType,
        data.targetPromptVersionId ?? null,
        data.resultPromptVersionId ?? null,
        data.status,
        data.title,
        data.rationale,
        data.proposedChange,
        data.expectedImpact,
        JSON.stringify(data.evidenceIds),
        data.createdAt.toISOString(),
        data.reviewedAt?.toISOString() ?? null
      );
  }
}

function toDomain(row: PromptImprovementSuggestionRow): PromptImprovementSuggestion {
  const props: PromptImprovementSuggestionProps = {
    id: row.id,
    agentType: row.agent_type,
    targetPromptVersionId: row.target_prompt_version_id ?? undefined,
    resultPromptVersionId: row.result_prompt_version_id ?? undefined,
    status: row.status,
    title: row.title,
    rationale: row.rationale,
    proposedChange: row.proposed_change,
    expectedImpact: row.expected_impact,
    evidenceIds: JSON.parse(row.evidence_ids) as string[],
    createdAt: new Date(row.created_at),
    reviewedAt: row.reviewed_at ? new Date(row.reviewed_at) : undefined
  };

  return PromptImprovementSuggestion.create(props);
}
