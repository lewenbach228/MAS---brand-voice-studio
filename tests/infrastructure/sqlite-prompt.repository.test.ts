import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { CreatePromptVersionUseCase } from "../../src/application/use-cases/create-prompt-version.use-case.js";
import { ActivatePromptVersionUseCase } from "../../src/application/use-cases/activate-prompt-version.use-case.js";
import { openSqliteDatabase, type SqliteDatabase } from "../../src/infrastructure/persistence/database.js";
import { runMigrations } from "../../src/infrastructure/persistence/migrations.js";
import { SqlitePromptRepository } from "../../src/infrastructure/persistence/repositories/sqlite-prompt.repository.js";
import type { Clock } from "../../src/shared/time/clock.js";

const fixedClock: Clock = {
  now: () => new Date("2026-04-16T00:00:00.000Z")
};

describe("SqlitePromptRepository", () => {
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

  it("persists prompt versions and keeps a single active prompt by agent type", async () => {
    tempDir = mkdtempSync(join(tmpdir(), "ultrafans-"));
    db = openSqliteDatabase(join(tempDir, "test.db"));
    runMigrations(db);

    const repository = new SqlitePromptRepository(db);
    const createPrompt = new CreatePromptVersionUseCase(repository, fixedClock);
    const activatePrompt = new ActivatePromptVersionUseCase(repository, fixedClock);

    const first = await createPrompt.execute({
      agentType: "writer",
      content: "Write a sourced article.",
      createdBy: "user_1"
    });

    const second = await createPrompt.execute({
      agentType: "writer",
      content: "Write a concise sourced article.",
      createdBy: "user_1"
    });

    await activatePrompt.execute(first.id);
    await activatePrompt.execute(second.id);

    expect((await repository.findById(first.id))?.status).toBe("archived");
    expect((await repository.findActiveByAgentType("writer"))?.id).toBe(second.id);
  });
});
