import type { EditorialConfig } from "../../domain/entities/editorial-config.js";

export interface EditorialConfigRepository {
  findActive(): Promise<EditorialConfig | null>;
  listRecent(limit: number): Promise<readonly EditorialConfig[]>;
  save(config: EditorialConfig): Promise<void>;
  archiveActive(updatedAt: Date): Promise<void>;
}
