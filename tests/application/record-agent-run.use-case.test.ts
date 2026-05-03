import { describe, expect, it } from "vitest";
import { RecordAgentRunUseCase } from "../../src/application/use-cases/record-agent-run.use-case.js";
import { AgentRun } from "../../src/domain/entities/agent-run.js";
import { EvaluationReport } from "../../src/domain/entities/evaluation-report.js";
import { FactCheckReport } from "../../src/domain/entities/fact-check-report.js";
import type { Clock } from "../../src/shared/time/clock.js";
import { InMemoryAgentRunRepository } from "./in-memory-agent-run.repository.js";
import { InMemoryEvaluationReportRepository } from "./in-memory-evaluation-report.repository.js";
import { InMemoryFactCheckReportRepository } from "./in-memory-fact-check-report.repository.js";
import { InMemoryMemoryRecordRepository } from "./in-memory-memory-record.repository.js";

const fixedClock: Clock = {
  now: () => new Date("2026-04-16T00:00:00.000Z")
};

describe("RecordAgentRunUseCase", () => {
  it("creates operational and strategic memory records for a run", async () => {
    const runs = new InMemoryAgentRunRepository();
    const factChecks = new InMemoryFactCheckReportRepository();
    const evaluations = new InMemoryEvaluationReportRepository();
    const memories = new InMemoryMemoryRecordRepository();
    const run = AgentRun.create({
      id: "run_1",
      status: "approved",
      topic: "Mercato football",
      factCheckEnabled: true,
      maxRevisionCycles: 3,
      promptVersionIds: ["prompt_1"],
      steps: [
        { name: "Research Agent", status: "completed", outputId: "research_1", durationMs: 10 },
        { name: "Fact-check Agent", status: "completed", outputId: "fact_1", durationMs: 12 },
        { name: "Evaluation Agent cycle 1", status: "completed", outputId: "eval_1", durationMs: 14 }
      ],
      createdAt: fixedClock.now(),
      completedAt: fixedClock.now()
    });
    await runs.save(run);
    await factChecks.save(
      FactCheckReport.create({
        id: "fact_1",
        runId: "run_1",
        researchPacketId: "research_1",
        enabled: true,
        approved: true,
        score: 9,
        verifiedClaims: ["Claim"],
        unsupportedClaims: [],
        issues: [],
        createdAt: fixedClock.now()
      })
    );
    await evaluations.save(
      EvaluationReport.create({
        id: "eval_1",
        runId: "run_1",
        draftDocumentId: "draft_1",
        approved: true,
        decision: "approved",
        scoreGlobal: 8.4,
        criteria: {
          factualAccuracy: 8,
          sourceCoverage: 9,
          promptCompliance: 8,
          clarity: 8,
          toneMatch: 8,
          completeness: 9
        },
        blockingIssues: [],
        revisionInstructions: ["Keep framing."],
        createdAt: fixedClock.now()
      })
    );

    const useCase = new RecordAgentRunUseCase(runs, factChecks, evaluations, memories, fixedClock);
    const output = await useCase.execute("run_1");

    expect(output.operationalMemory.toJSON().type).toBe("operational");
    expect(output.strategicMemory.toJSON().type).toBe("strategic");
    expect((await memories.listByRunId("run_1")).length).toBe(1);
    expect((await memories.listByType("strategic", 10)).length).toBe(1);
  });
});
