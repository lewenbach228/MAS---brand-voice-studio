import type { ContentFormat } from "../../domain/entities/draft-document.js";
import { AgentRun, type AgentRunStatus, type AgentRunStep } from "../../domain/entities/agent-run.js";
import type { DraftDocument } from "../../domain/entities/draft-document.js";
import type { EvaluationReport } from "../../domain/entities/evaluation-report.js";
import type { FactCheckReport } from "../../domain/entities/fact-check-report.js";
import type { ResearchPacket } from "../../domain/entities/research-packet.js";
import { createId } from "../../shared/ids/create-id.js";
import type { Clock } from "../../shared/time/clock.js";
import type { AgentRunRepository } from "../ports/agent-run.repository.js";
import type { DraftDocumentRepository } from "../ports/draft-document.repository.js";
import type { EvaluationReportRepository } from "../ports/evaluation-report.repository.js";
import type { EvaluatorPort } from "../ports/evaluator.port.js";
import type { FactCheckReportRepository } from "../ports/fact-check-report.repository.js";
import type { PromptRepository } from "../ports/prompt.repository.js";
import type { ResearchCollectorPort } from "../ports/research-collector.port.js";
import type { ResearchPacketRepository } from "../ports/research-packet.repository.js";
import type { SourceRepository } from "../ports/source.repository.js";
import type { WriterPort } from "../ports/writer.port.js";
import { ActivePromptNotFoundError } from "./active-prompt-not-found.error.js";
import { RunEvaluationUseCase } from "./run-evaluation.use-case.js";
import { RunFactCheckUseCase } from "./run-fact-check.use-case.js";
import { RunResearchUseCase } from "./run-research.use-case.js";
import { RunWriterUseCase } from "./run-writer.use-case.js";

export type RunEditorialWorkflowInput = {
  readonly topic?: string;
  readonly format?: ContentFormat;
  readonly factCheckEnabled?: boolean;
  readonly maxRevisionCycles?: number;
  readonly maxSources?: number;
  readonly minimumAcceptanceScore?: number;
  readonly humanReviewScoreThreshold?: number;
  readonly articleUrl?: string;
  readonly videoUrl?: string;
  readonly articleTitle?: string;
  readonly sourceText?: string;
};

export type RunEditorialWorkflowOutput = {
  readonly run: AgentRun;
  readonly researchPacket?: ResearchPacket;
  readonly factCheckReport?: FactCheckReport;
  readonly drafts: readonly DraftDocument[];
  readonly evaluationReports: readonly EvaluationReport[];
  readonly finalDraft?: DraftDocument;
};

export class RunEditorialWorkflowUseCase {
  constructor(
    private readonly agentRuns: AgentRunRepository,
    private readonly prompts: PromptRepository,
    private readonly sources: SourceRepository,
    private readonly collector: ResearchCollectorPort,
    private readonly researchPackets: ResearchPacketRepository,
    private readonly factCheckReports: FactCheckReportRepository,
    private readonly writer: WriterPort,
    private readonly drafts: DraftDocumentRepository,
    private readonly evaluator: EvaluatorPort,
    private readonly evaluationReports: EvaluationReportRepository,
    private readonly clock: Clock
  ) {}

  async execute(input: RunEditorialWorkflowInput): Promise<RunEditorialWorkflowOutput> {
    const writerPrompt = await this.prompts.findActiveByAgentType("writer");
    const evaluatorPrompt = await this.prompts.findActiveByAgentType("evaluator");

    if (!writerPrompt) {
      throw new ActivePromptNotFoundError("writer");
    }

    if (!evaluatorPrompt) {
      throw new ActivePromptNotFoundError("evaluator");
    }

    const normalizedTopic = deriveTopic(input);

    const factCheckEnabled = input.factCheckEnabled ?? true;
    const maxRevisionCycles = input.maxRevisionCycles ?? 3;
    let run = AgentRun.create({
      id: createId("run"),
      status: "running",
      topic: normalizedTopic,
      factCheckEnabled,
      maxRevisionCycles,
      promptVersionIds: [writerPrompt.id, evaluatorPrompt.id],
      steps: [],
      createdAt: this.clock.now()
    });
    await this.agentRuns.save(run);

    const drafts: DraftDocument[] = [];
    const evaluations: EvaluationReport[] = [];
    let researchPacket: ResearchPacket | undefined;
    let factCheckReport: FactCheckReport | undefined;

    try {
      const researchResult = await this.runStep("Research Agent", async () => {
        const useCase = new RunResearchUseCase(this.sources, this.collector, this.researchPackets, this.clock);
        return useCase.execute({
          topic: normalizedTopic,
          runId: run.id,
          maxSources: input.maxSources,
          articleUrl: input.articleUrl,
          videoUrl: input.videoUrl,
          articleTitle: input.articleTitle,
          sourceText: input.sourceText
        });
      });
      researchPacket = researchResult.output;
      run = run.addStep(researchResult.step);
      await this.agentRuns.save(run);

      if (factCheckEnabled) {
        const factCheckResult = await this.runStep("Fact-check Agent", async () => {
          const useCase = new RunFactCheckUseCase(this.researchPackets, this.factCheckReports, this.clock);
          return useCase.execute({
            researchPacketId: researchPacket!.id,
            enabled: true
          });
        });
        factCheckReport = factCheckResult.output;
        run = run.addStep(factCheckResult.step);
      } else {
        run = run.addStep({
          name: "Fact-check Agent",
          status: "skipped",
          durationMs: 0,
          message: "Fact-check disabled for this run."
        });
      }
      await this.agentRuns.save(run);

      for (let cycle = 0; cycle < maxRevisionCycles; cycle += 1) {
        const writerResult = await this.runStep(`Writer Agent cycle ${cycle + 1}`, async () => {
          const useCase = new RunWriterUseCase(
            this.prompts,
            this.researchPackets,
            this.factCheckReports,
            this.writer,
            this.drafts,
            this.clock
          );
          return useCase.execute({
            researchPacketId: researchPacket!.id,
            format: input.format ?? "linkedin_post",
            requireApprovedFactCheck: factCheckEnabled
          });
        });
        const draft = writerResult.output;
        drafts.push(draft);
        run = run.addStep(writerResult.step);
        await this.agentRuns.save(run);

        const evaluationResult = await this.runStep(`Evaluation Agent cycle ${cycle + 1}`, async () => {
          const useCase = new RunEvaluationUseCase(
            this.prompts,
            this.drafts,
            this.evaluator,
            this.evaluationReports,
            this.clock,
            this.researchPackets,
            this.factCheckReports
          );
          return useCase.execute({
            draftDocumentId: draft.id,
            minimumAcceptanceScore: input.minimumAcceptanceScore,
            humanReviewScoreThreshold: input.humanReviewScoreThreshold
          });
        });
        const evaluation = evaluationResult.output;
        evaluations.push(evaluation);
        run = run.addStep(evaluationResult.step);
        await this.agentRuns.save(run);

        if (evaluation.toJSON().approved) {
          run = run.complete("approved", this.clock.now());
          await this.agentRuns.save(run);
          return {
            run,
            researchPacket,
            factCheckReport,
            drafts,
            evaluationReports: evaluations,
            finalDraft: draft
          };
        }

        if (evaluation.toJSON().decision === "needs_human_review") {
          run = run.complete("needs_human_review", this.clock.now());
          await this.agentRuns.save(run);
          return {
            run,
            researchPacket,
            factCheckReport,
            drafts,
            evaluationReports: evaluations,
            finalDraft: draft
          };
        }
      }

      run = run.complete("needs_revision", this.clock.now());
      await this.agentRuns.save(run);
      return {
        run,
        researchPacket,
        factCheckReport,
        drafts,
        evaluationReports: evaluations,
        finalDraft: drafts.at(-1)
      };
    } catch (error) {
      run = run.addStep({
        name: "Workflow",
        status: "failed",
        durationMs: 0,
        message: error instanceof Error ? error.message : "Unknown workflow error"
      });
      run = run.complete("failed", this.clock.now());
      await this.agentRuns.save(run);
      throw error;
    }
  }

  private async runStep<T extends { id: string }>(
    name: string,
    action: () => Promise<T>
  ): Promise<{ output: T; step: AgentRunStep }> {
    const startedAt = Date.now();
    const output = await action();

    return {
      output,
      step: {
        name,
        status: "completed",
        outputId: output.id,
        durationMs: Date.now() - startedAt
      }
    };
  }
}

function deriveTopic(input: RunEditorialWorkflowInput): string {
  const explicitTopic = input.topic?.trim();
  if (explicitTopic) {
    return explicitTopic;
  }

  const explicitTitle = input.articleTitle?.trim();
  if (explicitTitle) {
    return explicitTitle;
  }

  const articleUrl = input.articleUrl?.trim();
  if (articleUrl) {
    return articleUrl;
  }

  const videoUrl = input.videoUrl?.trim();
  if (videoUrl) {
    return videoUrl;
  }

  const sourceText = input.sourceText?.trim();
  if (sourceText) {
    return sourceText.slice(0, 80);
  }

  throw new Error("A topic, source URL, video URL, or source text is required.");
}
