import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { MemoryRecord } from "../../src/domain/entities/memory-record.js";
import { openSqliteDatabase, type SqliteDatabase } from "../../src/infrastructure/persistence/database.js";
import { runMigrations } from "../../src/infrastructure/persistence/migrations.js";
import { SqliteMemoryRecordRepository } from "../../src/infrastructure/persistence/repositories/sqlite-memory-record.repository.js";

describe("SqliteMemoryRecordRepository", () => {
  let db: SqliteDatabase | null = null;
  let tempDir: string | null = null;

  afterEach(() => {
    db?.close();

    if (tempDir) {
      rmSync(tempDir, { recursive: true, force: true });
    }

    db = null;
    tempDir = null;
  });

  it("persists and loads memory records", async () => {
    tempDir = mkdtempSync(join(tmpdir(), "ultrafans-"));
    db = openSqliteDatabase(join(tempDir, "test.db"));
    runMigrations(db);

    const repository = new SqliteMemoryRecordRepository(db);
    const record = MemoryRecord.create({
      id: "memory_1",
      type: "operational",
      runId: "run_1",
      title: "Run approved",
      summary: "Workflow approved.",
      observations: ["Observation"],
      recommendations: ["Recommendation"],
      evidenceIds: ["run_1"],
      createdAt: new Date("2026-04-16T00:00:00.000Z")
    });

    await repository.save(record);

    expect((await repository.findById("memory_1"))?.toJSON().summary).toBe("Workflow approved.");
    expect((await repository.listByRunId("run_1")).length).toBe(1);
    expect((await repository.listByType("operational", 5)).length).toBe(1);
  });
});
