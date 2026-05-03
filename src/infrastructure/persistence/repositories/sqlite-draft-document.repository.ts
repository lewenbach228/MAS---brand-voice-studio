import type { DraftDocumentRepository } from "../../../application/ports/draft-document.repository.js";
import {
  type ContentFormat,
  DraftDocument,
  type DraftDocumentSection,
  type DraftDocumentStatus
} from "../../../domain/entities/draft-document.js";
import type { SqliteDatabase } from "../database.js";

type DraftDocumentRow = {
  id: string;
  run_id: string;
  research_packet_id: string;
  fact_check_report_id: string | null;
  prompt_version_id: string;
  status: string;
  title: string;
  format: ContentFormat;
  sections: string;
  source_urls: string;
  warnings: string;
  created_at: string;
};

export class SqliteDraftDocumentRepository implements DraftDocumentRepository {
  constructor(private readonly db: SqliteDatabase) {}

  async findById(id: string): Promise<DraftDocument | null> {
    const row = this.db.prepare("SELECT * FROM draft_documents WHERE id = ?").get(id) as
      | DraftDocumentRow
      | undefined;

    return row ? toDomain(row) : null;
  }

  async listRecent(limit: number): Promise<readonly DraftDocument[]> {
    const rows = this.db
      .prepare("SELECT * FROM draft_documents ORDER BY created_at DESC LIMIT ?")
      .all(limit) as DraftDocumentRow[];

    return rows.map(toDomain);
  }

  async save(draft: DraftDocument): Promise<void> {
    const data = draft.toJSON();

    this.db
      .prepare(
        `
          INSERT INTO draft_documents (
            id,
            run_id,
            research_packet_id,
            fact_check_report_id,
            prompt_version_id,
            status,
            title,
            format,
            sections,
            source_urls,
            warnings,
            created_at
          )
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          ON CONFLICT(id) DO UPDATE SET
            status = excluded.status,
            title = excluded.title,
            sections = excluded.sections,
            source_urls = excluded.source_urls,
            warnings = excluded.warnings
        `
      )
      .run(
        data.id,
        data.runId,
        data.researchPacketId,
        data.factCheckReportId ?? null,
        data.promptVersionId,
        data.status,
        data.title,
        data.format,
        JSON.stringify(data.sections),
        JSON.stringify(data.sourceUrls),
        JSON.stringify(data.warnings),
        data.createdAt.toISOString()
      );
  }
}

function toDomain(row: DraftDocumentRow): DraftDocument {
  return DraftDocument.create({
    id: row.id,
    runId: row.run_id,
    researchPacketId: row.research_packet_id,
    factCheckReportId: row.fact_check_report_id ?? undefined,
    promptVersionId: row.prompt_version_id,
    status: row.status as DraftDocumentStatus,
    title: row.title,
    format: row.format,
    sections: JSON.parse(row.sections) as DraftDocumentSection[],
    sourceUrls: JSON.parse(row.source_urls) as string[],
    warnings: JSON.parse(row.warnings) as string[],
    createdAt: new Date(row.created_at)
  });
}
