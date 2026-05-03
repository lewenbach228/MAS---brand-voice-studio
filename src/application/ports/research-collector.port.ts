import type { Source } from "../../domain/entities/source.js";

export type CollectedClaim = {
  readonly claim: string;
  readonly sourceUrl: string;
  readonly confidence: number;
  readonly observedAt: Date;
};

export type ResearchCollectionFailure = {
  readonly stage: "fetch" | "claim_extraction";
  readonly message: string;
  readonly sourceUrl: string;
  readonly statusCode?: number;
  readonly reason?: string;
};

export type ResearchCollectionRequest = {
  readonly topic: string;
  readonly source: Source;
  readonly articleUrl?: string;
  readonly videoUrl?: string;
  readonly articleTitle?: string;
  readonly sourceText?: string;
};

export interface ResearchCollectorPort {
  collect(request: ResearchCollectionRequest): Promise<readonly CollectedClaim[]>;
  getLastFailure?(): ResearchCollectionFailure | null;
}
