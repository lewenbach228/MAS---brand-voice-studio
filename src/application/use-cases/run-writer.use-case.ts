import type { ContentFormat } from "../../domain/entities/draft-document.js";
import { DraftDocument } from "../../domain/entities/draft-document.js";
import { createId } from "../../shared/ids/create-id.js";
import type { Clock } from "../../shared/time/clock.js";
import type { DraftDocumentRepository } from "../ports/draft-document.repository.js";
import type { FactCheckReportRepository } from "../ports/fact-check-report.repository.js";
import type { PromptRepository } from "../ports/prompt.repository.js";
import type { ResearchPacketRepository } from "../ports/research-packet.repository.js";
import type { WriterPort } from "../ports/writer.port.js";
import { ActivePromptNotFoundError } from "./active-prompt-not-found.error.js";
import { ResearchPacketNotFoundError } from "./run-fact-check.use-case.js";

export type RunWriterInput = {
  readonly researchPacketId: string;
  readonly format?: ContentFormat;
  readonly requireApprovedFactCheck?: boolean;
};

export class RunWriterUseCase {
  constructor(
    private readonly prompts: PromptRepository,
    private readonly researchPackets: ResearchPacketRepository,
    private readonly factCheckReports: FactCheckReportRepository,
    private readonly writer: WriterPort,
    private readonly drafts: DraftDocumentRepository,
    private readonly clock: Clock
  ) {}

  async execute(input: RunWriterInput): Promise<DraftDocument> {
    const prompt = await this.prompts.findActiveByAgentType("writer");

    if (!prompt) {
      throw new ActivePromptNotFoundError("writer");
    }

    const researchPacket = await this.researchPackets.findById(input.researchPacketId);

    if (!researchPacket) {
      throw new ResearchPacketNotFoundError(input.researchPacketId);
    }

    const factCheckReport = await this.factCheckReports.findByResearchPacketId(input.researchPacketId);
    const factCheckData = factCheckReport?.toJSON();

    const output = await this.writer.write({
      format: input.format ?? "linkedin_post",
      prompt,
      researchPacket,
      factCheckReport: factCheckReport ?? undefined
    });

    const packetData = researchPacket.toJSON();
    const sourceUrls = Array.from(new Set(packetData.facts.flatMap((fact) => fact.sourceUrls)));

    if (sourceUrls.length === 0) {
      const blocked = DraftDocument.create({
        id: createId("draft"),
        runId: packetData.runId,
        researchPacketId: packetData.id,
        factCheckReportId: factCheckData?.id,
        promptVersionId: prompt.id,
        status: "blocked",
        title: "Draft blocked by missing source evidence",
        format: input.format ?? "linkedin_post",
        sections: [
          {
            title: "Research gap",
            content:
              "The Writer Agent did not receive any source-backed claim URL from the research stage. The run can continue for inspection, but this draft should not be treated as publishable."
          }
        ],
        sourceUrls: [],
        warnings: mergeWarnings(output.warnings, [
          "Aucune URL source exploitable n'a ete remontee par la recherche pour ce sujet."
        ]),
        createdAt: this.clock.now()
      });

      await this.drafts.save(blocked);
      return blocked;
    }

    const draft = DraftDocument.create({
      id: createId("draft"),
      runId: packetData.runId,
      researchPacketId: packetData.id,
      factCheckReportId: factCheckData?.id,
      promptVersionId: prompt.id,
      status: "draft",
      title: output.title,
      format: input.format ?? "linkedin_post",
      sections: output.sections,
      sourceUrls,
      warnings: mergeWarnings(
        output.warnings,
        input.requireApprovedFactCheck && factCheckData?.enabled && !factCheckData.approved
          ? [
              "Fact-check non approuve: draft genere avec prudence, certaines affirmations doivent etre reformulees ou mieux sourcees."
            ]
          : []
      ),
      createdAt: this.clock.now()
    });

    await this.drafts.save(draft);
    return draft;
  }
}

function mergeWarnings(base: readonly string[], extra: readonly string[]): readonly string[] {
  return Array.from(new Set([...base, ...extra].filter((warning) => warning.trim().length > 0)));
}
