import type { MemoryRecordRepository } from "../../../application/ports/memory-record.repository.js";
import { MemoryRecord, type MemoryRecordProps, type MemoryRecordType } from "../../../domain/entities/memory-record.js";
import type { SqliteDatabase } from "../database.js";

type MemoryRecordRow = {
  id: string;
  type: MemoryRecordType;
  run_id: string | null;
  title: string;
  summary: string;
  observations: string;
  recommendations: string;
  evidence_ids: string;
  created_at: string;
};

export class SqliteMemoryRecordRepository implements MemoryRecordRepository {
  constructor(private readonly db: SqliteDatabase) {}

  async findById(id: string): Promise<MemoryRecord | null> {
    const row = this.db.prepare("SELECT * FROM memory_records WHERE id = ?").get(id) as MemoryRecordRow | undefined;
    return row ? toDomain(row) : null;
  }

  async listByRunId(runId: string): Promise<readonly MemoryRecord[]> {
    const rows = this.db
      .prepare("SELECT * FROM memory_records WHERE run_id = ? ORDER BY created_at DESC")
      .all(runId) as MemoryRecordRow[];

    return rows.map(toDomain);
  }

  async listByType(type: MemoryRecordType, limit: number): Promise<readonly MemoryRecord[]> {
    const rows = this.db
      .prepare("SELECT * FROM memory_records WHERE type = ? ORDER BY created_at DESC LIMIT ?")
      .all(type, limit) as MemoryRecordRow[];

    return rows.map(toDomain);
  }

  async listRecent(limit: number): Promise<readonly MemoryRecord[]> {
    const rows = this.db
      .prepare("SELECT * FROM memory_records ORDER BY created_at DESC LIMIT ?")
      .all(limit) as MemoryRecordRow[];

    return rows.map(toDomain);
  }

  async save(record: MemoryRecord): Promise<void> {
    const data = record.toJSON();

    this.db
      .prepare(
        `
          INSERT INTO memory_records (
            id,
            type,
            run_id,
            title,
            summary,
            observations,
            recommendations,
            evidence_ids,
            created_at
          )
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
          ON CONFLICT(id) DO UPDATE SET
            summary = excluded.summary,
            observations = excluded.observations,
            recommendations = excluded.recommendations,
            evidence_ids = excluded.evidence_ids
        `
      )
      .run(
        data.id,
        data.type,
        data.runId ?? null,
        data.title,
        data.summary,
        JSON.stringify(data.observations),
        JSON.stringify(data.recommendations),
        JSON.stringify(data.evidenceIds),
        data.createdAt.toISOString()
      );
  }
}

function toDomain(row: MemoryRecordRow): MemoryRecord {
  const props: MemoryRecordProps = {
    id: row.id,
    type: row.type,
    runId: row.run_id ?? undefined,
    title: row.title,
    summary: row.summary,
    observations: JSON.parse(row.observations) as string[],
    recommendations: JSON.parse(row.recommendations) as string[],
    evidenceIds: JSON.parse(row.evidence_ids) as string[],
    createdAt: new Date(row.created_at)
  };

  return MemoryRecord.create(props);
}
