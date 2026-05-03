import { MemoryRecord } from "../../domain/entities/memory-record.js";
import { createId } from "../../shared/ids/create-id.js";
import type { Clock } from "../../shared/time/clock.js";
import type { AgentRunRepository } from "../ports/agent-run.repository.js";
import type { EvaluationReportRepository } from "../ports/evaluation-report.repository.js";
import type { FactCheckReportRepository } from "../ports/fact-check-report.repository.js";
import type { MemoryRecordRepository } from "../ports/memory-record.repository.js";

export type RecordAgentRunOutput = {
  readonly operationalMemory: MemoryRecord;
  readonly strategicMemory: MemoryRecord;
};

export class AgentRunNotFoundError extends Error {
  constructor(id: string) {
    super(`Agent run not found: ${id}`);
  }
}

export class RecordAgentRunUseCase {
  constructor(
    private readonly agentRuns: AgentRunRepository,
    private readonly factCheckReports: FactCheckReportRepository,
    private readonly evaluationReports: EvaluationReportRepository,
    private readonly memories: MemoryRecordRepository,
    private readonly clock: Clock
  ) {}

  async execute(runId: string): Promise<RecordAgentRunOutput> {
    const run = await this.agentRuns.findById(runId);

    if (!run) {
      throw new AgentRunNotFoundError(runId);
    }

    const runData = run.toJSON();
    const latestFactCheck = await this.findFactCheckFromRunSteps(runData.steps);
    const latestEvaluation = await this.findEvaluationFromRunSteps(runData.steps);
    const operationalMemory = MemoryRecord.create({
      id: createId("memory"),
      type: "operational",
      runId,
      title: `Run ${runData.status}: ${runData.topic}`,
      summary: buildOperationalSummary(runData, latestEvaluation?.toJSON().scoreGlobal),
      observations: buildOperationalObservations(runData, latestFactCheck?.toJSON().enabled, latestEvaluation?.toJSON().decision),
      recommendations: buildOperationalRecommendations(runData, latestEvaluation?.toJSON().revisionInstructions ?? []),
      evidenceIds: buildEvidenceIds(runData.steps),
      createdAt: this.clock.now()
    });
    const strategicMemory = MemoryRecord.create({
      id: createId("memory"),
      type: "strategic",
      title: `Strategic learning: ${runData.topic}`,
      summary: buildStrategicSummary(runData, latestEvaluation?.toJSON().scoreGlobal),
      observations: buildStrategicObservations(runData, latestEvaluation?.toJSON().scoreGlobal),
      recommendations: buildStrategicRecommendations(runData, latestEvaluation?.toJSON().scoreGlobal),
      evidenceIds: [runId, ...buildEvidenceIds(runData.steps)],
      createdAt: this.clock.now()
    });

    await this.memories.save(operationalMemory);
    await this.memories.save(strategicMemory);

    return {
      operationalMemory,
      strategicMemory
    };
  }

  private async findFactCheckFromRunSteps(steps: readonly { name: string; outputId?: string }[]) {
    const factStep = [...steps].reverse().find((step) => step.name.includes("Fact-check") && step.outputId);
    return factStep?.outputId ? this.factCheckReports.findById(factStep.outputId) : null;
  }

  private async findEvaluationFromRunSteps(steps: readonly { name: string; outputId?: string }[]) {
    const evaluationStep = [...steps].reverse().find((step) => step.name.includes("Evaluation") && step.outputId);
    return evaluationStep?.outputId ? this.evaluationReports.findById(evaluationStep.outputId) : null;
  }
}

type RunData = {
  readonly status: string;
  readonly topic: string;
  readonly factCheckEnabled: boolean;
  readonly maxRevisionCycles: number;
  readonly steps: readonly {
    readonly name: string;
    readonly status: string;
    readonly outputId?: string;
    readonly durationMs: number;
    readonly message?: string;
  }[];
};

function buildOperationalSummary(run: RunData, score?: number): string {
  const scoreText = score === undefined ? "without evaluation score" : `with evaluation score ${score}/10`;
  return `Workflow for "${run.topic}" finished with status ${run.status} ${scoreText}.`;
}

function buildOperationalObservations(run: RunData, factCheckEnabled?: boolean, decision?: string): readonly string[] {
  return [
    `Fact-check requested: ${run.factCheckEnabled ? "yes" : "no"}.`,
    `Fact-check executed: ${factCheckEnabled === undefined ? "no" : factCheckEnabled ? "yes" : "bypassed"}.`,
    `Workflow steps executed: ${run.steps.length}.`,
    `Final evaluation decision: ${decision ?? "not available"}.`,
    `Max revision cycles configured: ${run.maxRevisionCycles}.`
  ];
}

function buildOperationalRecommendations(run: RunData, revisionInstructions: readonly string[]): readonly string[] {
  if (revisionInstructions.length > 0) {
    return revisionInstructions;
  }

  if (!run.factCheckEnabled) {
    return ["Consider enabling fact-check for high-stakes or source-sensitive topics."];
  }

  return ["Keep current workflow configuration for similar topics."];
}

function buildStrategicSummary(run: RunData, score?: number): string {
  if (run.status === "approved") {
    return `Successful workflow pattern for "${run.topic}" can be reused as a baseline.`;
  }

  return `Workflow for "${run.topic}" exposed improvement opportunities${score === undefined ? "." : ` with score ${score}/10.`}`;
}

function buildStrategicObservations(run: RunData, score?: number): readonly string[] {
  const observations = [
    `Status pattern: ${run.status}.`,
    `Fact-check toggle was ${run.factCheckEnabled ? "enabled" : "disabled"}.`
  ];

  if (score !== undefined) {
    observations.push(`Latest evaluation score: ${score}/10.`);
  }

  if (run.steps.some((step) => step.status === "skipped")) {
    observations.push("At least one workflow step was skipped.");
  }

  return observations;
}

function buildStrategicRecommendations(run: RunData, score?: number): readonly string[] {
  const recommendations: string[] = [];

  if (!run.factCheckEnabled) {
    recommendations.push("For topics with factual risk, recommend enabling Fact-check Agent by default.");
  }

  if (score !== undefined && score < 8) {
    recommendations.push("Analyze evaluation instructions before changing prompts; score is below acceptance threshold.");
  }

  if (run.status === "approved") {
    recommendations.push("Use this run as a positive reference for future prompt improvement analysis.");
  }

  return recommendations.length > 0 ? recommendations : ["No strategic prompt change recommended yet."];
}

function buildEvidenceIds(steps: readonly { outputId?: string }[]): readonly string[] {
  return steps.map((step) => step.outputId).filter((id): id is string => Boolean(id));
}
