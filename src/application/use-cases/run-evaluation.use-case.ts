import { EvaluationReport } from "../../domain/entities/evaluation-report.js";
import { decideEvaluation } from "../../domain/services/evaluation-policy.service.js";
import { AgentScore } from "../../domain/value-objects/agent-score.js";
import { createId } from "../../shared/ids/create-id.js";
import type { Clock } from "../../shared/time/clock.js";
import type { DraftDocumentRepository } from "../ports/draft-document.repository.js";
import type { EvaluationReportRepository } from "../ports/evaluation-report.repository.js";
import type { EvaluatorPort } from "../ports/evaluator.port.js";
import type { FactCheckReportRepository } from "../ports/fact-check-report.repository.js";
import type { PromptRepository } from "../ports/prompt.repository.js";
import type { ResearchPacketRepository } from "../ports/research-packet.repository.js";
import { ActivePromptNotFoundError } from "./active-prompt-not-found.error.js";

export type RunEvaluationInput = {
  readonly draftDocumentId: string;
  readonly minimumAcceptanceScore?: number;
  readonly humanReviewScoreThreshold?: number;
};

export class DraftDocumentNotFoundError extends Error {
  constructor(id: string) {
    super(`Draft document not found: ${id}`);
  }
}

export class RunEvaluationUseCase {
  constructor(
    private readonly prompts: PromptRepository,
    private readonly drafts: DraftDocumentRepository,
    private readonly evaluator: EvaluatorPort,
    private readonly reports: EvaluationReportRepository,
    private readonly clock: Clock,
    private readonly researchPackets?: ResearchPacketRepository,
    private readonly factCheckReports?: FactCheckReportRepository
  ) {}

  async execute(input: RunEvaluationInput): Promise<EvaluationReport> {
    const prompt = await this.prompts.findActiveByAgentType("evaluator");

    if (!prompt) {
      throw new ActivePromptNotFoundError("evaluator");
    }

    const draft = await this.drafts.findById(input.draftDocumentId);

    if (!draft) {
      throw new DraftDocumentNotFoundError(input.draftDocumentId);
    }

    const draftData = draft.toJSON();
    const researchPacket = this.researchPackets
      ? await this.researchPackets.findById(draftData.researchPacketId)
      : null;
    const factCheckReport =
      this.factCheckReports && draftData.factCheckReportId
        ? await this.factCheckReports.findById(draftData.factCheckReportId)
        : null;

    const output = await this.evaluator.evaluate({ draft, prompt, researchPacket, factCheckReport });
    const scoreGlobal = averageCriteria(output.criteria);
    const decision = decideEvaluation(AgentScore.create(scoreGlobal), {
      minimumAcceptanceScore: AgentScore.create(input.minimumAcceptanceScore ?? 8),
      humanReviewScoreThreshold: AgentScore.create(input.humanReviewScoreThreshold ?? 6.5)
    });
    const approved = decision === "approved" && output.blockingIssues.length === 0;

    const report = EvaluationReport.create({
      id: createId("eval"),
      runId: draftData.runId,
      draftDocumentId: draftData.id,
      approved,
      decision: approved ? "approved" : decision === "approved" ? "needs_revision" : decision,
      scoreGlobal,
      criteria: output.criteria,
      blockingIssues: output.blockingIssues,
      revisionInstructions: output.revisionInstructions,
      createdAt: this.clock.now()
    });

    await this.reports.save(report);
    return report;
  }
}

function averageCriteria(criteria: {
  readonly factualAccuracy: number;
  readonly sourceCoverage: number;
  readonly promptCompliance: number;
  readonly clarity: number;
  readonly toneMatch: number;
  readonly completeness: number;
}): number {
  const values = Object.values(criteria);
  return Number((values.reduce((sum, value) => sum + value, 0) / values.length).toFixed(1));
}
