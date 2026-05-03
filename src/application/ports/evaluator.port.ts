import type { DraftDocument } from "../../domain/entities/draft-document.js";
import type { EvaluationCriteria } from "../../domain/entities/evaluation-report.js";
import type { FactCheckReport } from "../../domain/entities/fact-check-report.js";
import type { PromptVersion } from "../../domain/entities/prompt-version.js";
import type { ResearchPacket } from "../../domain/entities/research-packet.js";

export type EvaluatorRequest = {
  readonly draft: DraftDocument;
  readonly prompt: PromptVersion;
  readonly researchPacket?: ResearchPacket | null;
  readonly factCheckReport?: FactCheckReport | null;
};

export type EvaluatorOutput = {
  readonly criteria: EvaluationCriteria;
  readonly blockingIssues: readonly string[];
  readonly revisionInstructions: readonly string[];
};

export interface EvaluatorPort {
  evaluate(request: EvaluatorRequest): Promise<EvaluatorOutput>;
}
