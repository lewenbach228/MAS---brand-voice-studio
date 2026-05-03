import type { ResearchPacketRepository } from "../../../application/ports/research-packet.repository.js";
import { ResearchPacket, type ResearchConflict, type ResearchFact } from "../../../domain/entities/research-packet.js";
import type { SqliteDatabase } from "../database.js";

type ResearchPacketRow = {
  id: string;
  run_id: string;
  topic: string;
  facts: string;
  conflicts: string;
  unknowns: string;
  retrieved_at: string;
};

export class SqliteResearchPacketRepository implements ResearchPacketRepository {
  constructor(private readonly db: SqliteDatabase) {}

  async findById(id: string): Promise<ResearchPacket | null> {
    const row = this.db.prepare("SELECT * FROM research_packets WHERE id = ?").get(id) as ResearchPacketRow | undefined;
    return row ? toDomain(row) : null;
  }

  async listRecent(limit: number): Promise<readonly ResearchPacket[]> {
    const rows = this.db
      .prepare("SELECT * FROM research_packets ORDER BY retrieved_at DESC LIMIT ?")
      .all(limit) as ResearchPacketRow[];

    return rows.map(toDomain);
  }

  async save(packet: ResearchPacket): Promise<void> {
    const data = packet.toJSON();

    this.db
      .prepare(
        `
          INSERT INTO research_packets (
            id,
            run_id,
            topic,
            facts,
            conflicts,
            unknowns,
            retrieved_at
          )
          VALUES (?, ?, ?, ?, ?, ?, ?)
          ON CONFLICT(id) DO UPDATE SET
            facts = excluded.facts,
            conflicts = excluded.conflicts,
            unknowns = excluded.unknowns,
            retrieved_at = excluded.retrieved_at
        `
      )
      .run(
        data.id,
        data.runId,
        data.topic,
        JSON.stringify(data.facts),
        JSON.stringify(data.conflicts),
        JSON.stringify(data.unknowns),
        data.retrievedAt.toISOString()
      );
  }
}

function toDomain(row: ResearchPacketRow): ResearchPacket {
  return ResearchPacket.create({
    id: row.id,
    runId: row.run_id,
    topic: row.topic,
    facts: JSON.parse(row.facts) as ResearchFact[],
    conflicts: JSON.parse(row.conflicts) as ResearchConflict[],
    unknowns: JSON.parse(row.unknowns) as string[],
    retrievedAt: new Date(row.retrieved_at)
  });
}
