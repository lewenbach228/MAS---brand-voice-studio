import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { ResearchPacket } from "../../src/domain/entities/research-packet.js";
import { openSqliteDatabase, type SqliteDatabase } from "../../src/infrastructure/persistence/database.js";
import { runMigrations } from "../../src/infrastructure/persistence/migrations.js";
import { SqliteResearchPacketRepository } from "../../src/infrastructure/persistence/repositories/sqlite-research-packet.repository.js";

describe("SqliteResearchPacketRepository", () => {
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

  it("persists and loads research packets", async () => {
    tempDir = mkdtempSync(join(tmpdir(), "ultrafans-"));
    db = openSqliteDatabase(join(tempDir, "test.db"));
    runMigrations(db);

    const repository = new SqliteResearchPacketRepository(db);
    const packet = ResearchPacket.create({
      id: "research_1",
      runId: "run_1",
      topic: "Mercato football",
      facts: [
        {
          claim: "Official source confirmed context.",
          sourceIds: ["src_1"],
          sourceUrls: ["https://example.com"],
          confidence: 0.9
        }
      ],
      conflicts: [],
      unknowns: [],
      retrievedAt: new Date("2026-04-16T00:00:00.000Z")
    });

    await repository.save(packet);

    expect((await repository.findById("research_1"))?.toJSON().topic).toBe("Mercato football");
    expect((await repository.listRecent(5)).length).toBe(1);
  });
});
