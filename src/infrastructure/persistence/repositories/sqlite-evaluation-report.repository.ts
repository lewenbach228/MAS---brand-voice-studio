import type { EvaluationReportRepository } from "../../../application/ports/evaluation-report.repository.js";
import {
  EvaluationReport,
  type EvaluationCriteria,
  type EvaluationReportProps
} from "../../../domain/entities/evaluation-report.js";
import type { SqliteDatabase } from "../database.js";

type EvaluationReportRow = {
  id: string;
  run_id: string;
  draft_document_id: string;
  approved: number;
  decision: "approved" | "needs_revision" | "needs_human_review";
  score_global: number;
  criteria: string;
  blocking_issues: string;
  revision_instructions: string;
  created_at: string;
};

export class SqliteEvaluationReportRepository implements EvaluationReportRepository {
  constructor(private readonly db: SqliteDatabase) {}

  async findById(id: string): Promise<EvaluationReport | null> {
    const row = this.db.prepare("SELECT * FROM evaluation_reports WHERE id = ?").get(id) as
      | EvaluationReportRow
      | undefined;

    return row ? toDomain(row) : null;
  }

  async findByDraftDocumentId(draftDocumentId: string): Promise<EvaluationReport | null> {
    const row = this.db
      .prepare("SELECT * FROM evaluation_reports WHERE draft_document_id = ? ORDER BY created_at DESC LIMIT 1")
      .get(draftDocumentId) as EvaluationReportRow | undefined;

    return row ? toDomain(row) : null;
  }

  async listRecent(limit: number): Promise<readonly EvaluationReport[]> {
    const rows = this.db
      .prepare("SELECT * FROM evaluation_reports ORDER BY created_at DESC LIMIT ?")
      .all(limit) as EvaluationReportRow[];

    return rows.map(toDomain);
  }

  async save(report: EvaluationReport): Promise<void> {
    const data = report.toJSON();

    this.db
      .prepare(
        `
          INSERT INTO evaluation_reports (
            id,
            run_id,
            draft_document_id,
            approved,
            decision,
            score_global,
            criteria,
            blocking_issues,
            revision_instructions,
            created_at
          )
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          ON CONFLICT(id) DO UPDATE SET
            approved = excluded.approved,
            decision = excluded.decision,
            score_global = excluded.score_global,
            criteria = excluded.criteria,
            blocking_issues = excluded.blocking_issues,
            revision_instructions = excluded.revision_instructions
        `
      )
      .run(
        data.id,
        data.runId,
        data.draftDocumentId,
        data.approved ? 1 : 0,
        data.decision,
        data.scoreGlobal,
        JSON.stringify(data.criteria),
        JSON.stringify(data.blockingIssues),
        JSON.stringify(data.revisionInstructions),
        data.createdAt.toISOString()
      );
  }
}

function toDomain(row: EvaluationReportRow): EvaluationReport {
  const props: EvaluationReportProps = {
    id: row.id,
    runId: row.run_id,
    draftDocumentId: row.draft_document_id,
    approved: row.approved === 1,
    decision: row.decision,
    scoreGlobal: row.score_global,
    criteria: JSON.parse(row.criteria) as EvaluationCriteria,
    blockingIssues: JSON.parse(row.blocking_issues) as string[],
    revisionInstructions: JSON.parse(row.revision_instructions) as string[],
    createdAt: new Date(row.created_at)
  };

  return EvaluationReport.create(props);
}
