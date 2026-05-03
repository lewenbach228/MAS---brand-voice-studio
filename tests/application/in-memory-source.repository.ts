import type { SourceRepository } from "../../src/application/ports/source.repository.js";
import { Source, type SourceStatus } from "../../src/domain/entities/source.js";

export class InMemorySourceRepository implements SourceRepository {
  private readonly sources = new Map<string, Source>();

  async findSourceById(id: string): Promise<Source | null> {
    return this.sources.get(id) ?? null;
  }

  async listSources(status?: SourceStatus): Promise<readonly Source[]> {
    const sources = Array.from(this.sources.values());
    return status ? sources.filter((source) => source.status === status) : sources;
  }

  async saveSource(source: Source): Promise<void> {
    this.sources.set(source.id, source);
  }
}
