import type { MemoryRecord, MemoryRecordType } from "../../domain/entities/memory-record.js";

export interface MemoryRecordRepository {
  findById(id: string): Promise<MemoryRecord | null>;
  listByRunId(runId: string): Promise<readonly MemoryRecord[]>;
  listByType(type: MemoryRecordType, limit: number): Promise<readonly MemoryRecord[]>;
  listRecent(limit: number): Promise<readonly MemoryRecord[]>;
  save(record: MemoryRecord): Promise<void>;
}
