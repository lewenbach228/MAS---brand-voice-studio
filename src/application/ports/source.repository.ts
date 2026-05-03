import type { Source, SourceStatus } from "../../domain/entities/source.js";

export interface SourceRepository {
  findSourceById(id: string): Promise<Source | null>;
  listSources(status?: SourceStatus): Promise<readonly Source[]>;
  saveSource(source: Source): Promise<void>;
}
