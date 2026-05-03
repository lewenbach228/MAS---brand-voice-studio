import type { DraftDocument } from "../../domain/entities/draft-document.js";

export interface DraftDocumentRepository {
  findById(id: string): Promise<DraftDocument | null>;
  listRecent(limit: number): Promise<readonly DraftDocument[]>;
  save(draft: DraftDocument): Promise<void>;
}
