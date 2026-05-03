import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { FactCheckReport } from "../../src/domain/entities/fact-check-report.js";
import { openSqliteDatabase, type SqliteDatabase } from "../../src/infrastructure/persistence/database.js";
import { runMigrations } from "../../src/infrastructure/persistence/migrations.js";
import { SqliteFactCheckReportRepository } from "../../src/infrastructure/persistence/repositories/sqlite-fact-check-report.repository.js";

describe("SqliteFactCheckReportRepository", () => {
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

  it("persists and loads fact-check reports", async () => {
    tempDir = mkdtempSync(join(tmpdir(), "ultrafans-"));
    db = openSqliteDatabase(join(tempDir, "test.db"));
    runMigrations(db);

    const repository = new SqliteFactCheckReportRepository(db);
    const report = FactCheckReport.create({
      id: "fact_1",
      runId: "run_1",
      researchPacketId: "research_1",
      enabled: true,
      approved: true,
      score: 9.6,
      verifiedClaims: ["Claim"],
      unsupportedClaims: [],
      issues: [],
      createdAt: new Date("2026-04-16T00:00:00.000Z")
    });

    await repository.save(report);

    expect((await repository.findById("fact_1"))?.toJSON().score).toBe(9.6);
    expect((await repository.findByResearchPacketId("research_1"))?.id).toBe("fact_1");
    expect((await repository.listRecent(5)).length).toBe(1);
  });
});
