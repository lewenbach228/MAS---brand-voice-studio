import type { MemoryRecordRepository } from "../../src/application/ports/memory-record.repository.js";
import type { MemoryRecord, MemoryRecordType } from "../../src/domain/entities/memory-record.js";

export class InMemoryMemoryRecordRepository implements MemoryRecordRepository {
  private readonly records = new Map<string, MemoryRecord>();

  async findById(id: string): Promise<MemoryRecord | null> {
    return this.records.get(id) ?? null;
  }

  async listByRunId(runId: string): Promise<readonly MemoryRecord[]> {
    return Array.from(this.records.values()).filter((record) => record.toJSON().runId === runId);
  }

  async listByType(type: MemoryRecordType, limit: number): Promise<readonly MemoryRecord[]> {
    return Array.from(this.records.values())
      .filter((record) => record.toJSON().type === type)
      .slice(0, limit);
  }

  async listRecent(limit: number): Promise<readonly MemoryRecord[]> {
    return Array.from(this.records.values())
      .sort((a, b) => b.toJSON().createdAt.getTime() - a.toJSON().createdAt.getTime())
      .slice(0, limit);
  }

  async save(record: MemoryRecord): Promise<void> {
    this.records.set(record.id, record);
  }
}
