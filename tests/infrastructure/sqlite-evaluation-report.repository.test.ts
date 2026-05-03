import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { EvaluationReport } from "../../src/domain/entities/evaluation-report.js";
import { openSqliteDatabase, type SqliteDatabase } from "../../src/infrastructure/persistence/database.js";
import { runMigrations } from "../../src/infrastructure/persistence/migrations.js";
import { SqliteEvaluationReportRepository } from "../../src/infrastructure/persistence/repositories/sqlite-evaluation-report.repository.js";

describe("SqliteEvaluationReportRepository", () => {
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

  it("persists and loads evaluation reports", async () => {
    tempDir = mkdtempSync(join(tmpdir(), "ultrafans-"));
    db = openSqliteDatabase(join(tempDir, "test.db"));
    runMigrations(db);

    const repository = new SqliteEvaluationReportRepository(db);
    const report = EvaluationReport.create({
      id: "eval_1",
      runId: "run_1",
      draftDocumentId: "draft_1",
      approved: true,
      decision: "approved",
      scoreGlobal: 8.4,
      criteria: {
        factualAccuracy: 8,
        sourceCoverage: 9,
        promptCompliance: 8,
        clarity: 8,
        toneMatch: 8,
        completeness: 9
      },
      blockingIssues: [],
      revisionInstructions: ["Keep source framing."],
      createdAt: new Date("2026-04-16T00:00:00.000Z")
    });

    await repository.save(report);

    expect((await repository.findById("eval_1"))?.toJSON().scoreGlobal).toBe(8.4);
    expect((await repository.findByDraftDocumentId("draft_1"))?.id).toBe("eval_1");
    expect((await repository.listRecent(5)).length).toBe(1);
  });
});
