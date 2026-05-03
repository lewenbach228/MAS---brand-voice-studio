import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { AgentRun } from "../../src/domain/entities/agent-run.js";
import { openSqliteDatabase, type SqliteDatabase } from "../../src/infrastructure/persistence/database.js";
import { runMigrations } from "../../src/infrastructure/persistence/migrations.js";
import { SqliteAgentRunRepository } from "../../src/infrastructure/persistence/repositories/sqlite-agent-run.repository.js";

describe("SqliteAgentRunRepository", () => {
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

  it("persists and loads agent runs", async () => {
    tempDir = mkdtempSync(join(tmpdir(), "ultrafans-"));
    db = openSqliteDatabase(join(tempDir, "test.db"));
    runMigrations(db);

    const repository = new SqliteAgentRunRepository(db);
    const run = AgentRun.create({
      id: "run_1",
      status: "approved",
      topic: "Mercato football",
      factCheckEnabled: true,
      maxRevisionCycles: 3,
      promptVersionIds: ["prompt_1"],
      steps: [{ name: "Research Agent", status: "completed", outputId: "research_1", durationMs: 12 }],
      createdAt: new Date("2026-04-16T00:00:00.000Z"),
      completedAt: new Date("2026-04-16T00:00:01.000Z")
    });

    await repository.save(run);

    expect((await repository.findById("run_1"))?.toJSON().steps.length).toBe(1);
    expect((await repository.listRecent(5)).length).toBe(1);
  });
});
