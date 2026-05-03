import type { DraftDocumentRepository } from "../../src/application/ports/draft-document.repository.js";
import type { DraftDocument } from "../../src/domain/entities/draft-document.js";

export class InMemoryDraftDocumentRepository implements DraftDocumentRepository {
  private readonly drafts = new Map<string, DraftDocument>();

  async findById(id: string): Promise<DraftDocument | null> {
    return this.drafts.get(id) ?? null;
  }

  async listRecent(limit: number): Promise<readonly DraftDocument[]> {
    return Array.from(this.drafts.values())
      .sort((a, b) => b.toJSON().createdAt.getTime() - a.toJSON().createdAt.getTime())
      .slice(0, limit);
  }

  async save(draft: DraftDocument): Promise<void> {
    this.drafts.set(draft.id, draft);
  }
}
