import type { FactCheckReport } from "../../domain/entities/fact-check-report.js";
import type { PromptVersion } from "../../domain/entities/prompt-version.js";
import type { ResearchPacket } from "../../domain/entities/research-packet.js";
import type { ContentFormat, DraftDocumentSection } from "../../domain/entities/draft-document.js";

export type WriterRequest = {
  readonly format: ContentFormat;
  readonly prompt: PromptVersion;
  readonly researchPacket: ResearchPacket;
  readonly factCheckReport?: FactCheckReport;
};

export type WriterOutput = {
  readonly title: string;
  readonly sections: readonly DraftDocumentSection[];
  readonly warnings: readonly string[];
};

export interface WriterPort {
  write(request: WriterRequest): Promise<WriterOutput>;
}
