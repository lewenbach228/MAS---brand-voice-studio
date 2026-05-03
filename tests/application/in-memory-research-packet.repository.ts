import type { ResearchPacketRepository } from "../../src/application/ports/research-packet.repository.js";
import type { ResearchPacket } from "../../src/domain/entities/research-packet.js";

export class InMemoryResearchPacketRepository implements ResearchPacketRepository {
  private readonly packets = new Map<string, ResearchPacket>();

  async findById(id: string): Promise<ResearchPacket | null> {
    return this.packets.get(id) ?? null;
  }

  async listRecent(limit: number): Promise<readonly ResearchPacket[]> {
    return Array.from(this.packets.values())
      .sort((a, b) => b.toJSON().retrievedAt.getTime() - a.toJSON().retrievedAt.getTime())
      .slice(0, limit);
  }

  async save(packet: ResearchPacket): Promise<void> {
    this.packets.set(packet.id, packet);
  }
}
