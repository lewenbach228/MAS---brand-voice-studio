import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { DraftDocument } from "../../src/domain/entities/draft-document.js";
import { openSqliteDatabase, type SqliteDatabase } from "../../src/infrastructure/persistence/database.js";
import { runMigrations } from "../../src/infrastructure/persistence/migrations.js";
import { SqliteDraftDocumentRepository } from "../../src/infrastructure/persistence/repositories/sqlite-draft-document.repository.js";

describe("SqliteDraftDocumentRepository", () => {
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

  it("persists and loads draft documents", async () => {
    tempDir = mkdtempSync(join(tmpdir(), "ultrafans-"));
    db = openSqliteDatabase(join(tempDir, "test.db"));
    runMigrations(db);

    const repository = new SqliteDraftDocumentRepository(db);
    const draft = DraftDocument.create({
      id: "draft_1",
      runId: "run_1",
      researchPacketId: "research_1",
      factCheckReportId: "fact_1",
      promptVersionId: "prompt_1",
      status: "draft",
      title: "Mercato football",
      format: "linkedin_post",
      sections: [{ title: "Facts", content: "Sourced claim." }],
      sourceUrls: ["https://example.com"],
      warnings: [],
      createdAt: new Date("2026-04-16T00:00:00.000Z")
    });

    await repository.save(draft);

    expect((await repository.findById("draft_1"))?.toJSON().title).toBe("Mercato football");
    expect((await repository.listRecent(5)).length).toBe(1);
  });
});
