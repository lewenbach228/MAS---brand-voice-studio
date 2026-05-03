import type { ResearchPacket } from "../../domain/entities/research-packet.js";

export interface ResearchPacketRepository {
  findById(id: string): Promise<ResearchPacket | null>;
  listRecent(limit: number): Promise<readonly ResearchPacket[]>;
  save(packet: ResearchPacket): Promise<void>;
}
