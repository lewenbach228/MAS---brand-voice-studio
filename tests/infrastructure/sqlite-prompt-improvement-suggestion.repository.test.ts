import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { PromptImprovementSuggestion } from "../../src/domain/entities/prompt-improvement-suggestion.js";
import { openSqliteDatabase, type SqliteDatabase } from "../../src/infrastructure/persistence/database.js";
import { runMigrations } from "../../src/infrastructure/persistence/migrations.js";
import { SqlitePromptImprovementSuggestionRepository } from "../../src/infrastructure/persistence/repositories/sqlite-prompt-improvement-suggestion.repository.js";

describe("SqlitePromptImprovementSuggestionRepository", () => {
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

  it("persists and loads prompt improvement suggestions", async () => {
    tempDir = mkdtempSync(join(tmpdir(), "ultrafans-"));
    db = openSqliteDatabase(join(tempDir, "test.db"));
    runMigrations(db);

    const repository = new SqlitePromptImprovementSuggestionRepository(db);
    const suggestion = PromptImprovementSuggestion.create({
      id: "suggestion_1",
      agentType: "writer",
      targetPromptVersionId: "prompt_1",
      resultPromptVersionId: "prompt_2",
      status: "pending",
      title: "Improve sources",
      rationale: "Source coverage is weak.",
      proposedChange: "Add source citation rule.",
      expectedImpact: "Better source coverage.",
      evidenceIds: ["eval_1"],
      createdAt: new Date("2026-04-16T00:00:00.000Z")
    });

    await repository.save(suggestion);

    expect((await repository.findById("suggestion_1"))?.toJSON().title).toBe("Improve sources");
    expect((await repository.findById("suggestion_1"))?.toJSON().resultPromptVersionId).toBe("prompt_2");
    expect((await repository.listByStatus("pending", 5)).length).toBe(1);
    expect((await repository.listRecent(5)).length).toBe(1);
  });
});
