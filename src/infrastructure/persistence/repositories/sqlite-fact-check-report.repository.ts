import type { FactCheckReportRepository } from "../../../application/ports/fact-check-report.repository.js";
import {
  FactCheckReport,
  type FactCheckIssue,
  type FactCheckReportProps
} from "../../../domain/entities/fact-check-report.js";
import type { SqliteDatabase } from "../database.js";

type FactCheckReportRow = {
  id: string;
  run_id: string;
  research_packet_id: string;
  enabled: number;
  approved: number;
  score: number;
  verified_claims: string;
  unsupported_claims: string;
  issues: string;
  created_at: string;
};

export class SqliteFactCheckReportRepository implements FactCheckReportRepository {
  constructor(private readonly db: SqliteDatabase) {}

  async findById(id: string): Promise<FactCheckReport | null> {
    const row = this.db.prepare("SELECT * FROM fact_check_reports WHERE id = ?").get(id) as
      | FactCheckReportRow
      | undefined;

    return row ? toDomain(row) : null;
  }

  async findByResearchPacketId(researchPacketId: string): Promise<FactCheckReport | null> {
    const row = this.db
      .prepare("SELECT * FROM fact_check_reports WHERE research_packet_id = ? ORDER BY created_at DESC LIMIT 1")
      .get(researchPacketId) as FactCheckReportRow | undefined;

    return row ? toDomain(row) : null;
  }

  async listRecent(limit: number): Promise<readonly FactCheckReport[]> {
    const rows = this.db
      .prepare("SELECT * FROM fact_check_reports ORDER BY created_at DESC LIMIT ?")
      .all(limit) as FactCheckReportRow[];

    return rows.map(toDomain);
  }

  async save(report: FactCheckReport): Promise<void> {
    const data = report.toJSON();

    this.db
      .prepare(
        `
          INSERT INTO fact_check_reports (
            id,
            run_id,
            research_packet_id,
            enabled,
            approved,
            score,
            verified_claims,
            unsupported_claims,
            issues,
            created_at
          )
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          ON CONFLICT(id) DO UPDATE SET
            approved = excluded.approved,
            score = excluded.score,
            verified_claims = excluded.verified_claims,
            unsupported_claims = excluded.unsupported_claims,
            issues = excluded.issues
        `
      )
      .run(
        data.id,
        data.runId,
        data.researchPacketId,
        data.enabled ? 1 : 0,
        data.approved ? 1 : 0,
        data.score,
        JSON.stringify(data.verifiedClaims),
        JSON.stringify(data.unsupportedClaims),
        JSON.stringify(data.issues),
        data.createdAt.toISOString()
      );
  }
}

function toDomain(row: FactCheckReportRow): FactCheckReport {
  const props: FactCheckReportProps = {
    id: row.id,
    runId: row.run_id,
    researchPacketId: row.research_packet_id,
    enabled: row.enabled === 1,
    approved: row.approved === 1,
    score: row.score,
    verifiedClaims: JSON.parse(row.verified_claims) as string[],
    unsupportedClaims: JSON.parse(row.unsupported_claims) as string[],
    issues: JSON.parse(row.issues) as FactCheckIssue[],
    createdAt: new Date(row.created_at)
  };

  return FactCheckReport.create(props);
}
