import { describe, expect, it } from "vitest";
import { SuggestPromptImprovementsUseCase } from "../../src/application/use-cases/suggest-prompt-improvements.use-case.js";
import { CreatePromptVersionUseCase } from "../../src/application/use-cases/create-prompt-version.use-case.js";
import { ActivatePromptVersionUseCase } from "../../src/application/use-cases/activate-prompt-version.use-case.js";
import { EvaluationReport } from "../../src/domain/entities/evaluation-report.js";
import { MemoryRecord } from "../../src/domain/entities/memory-record.js";
import type { Clock } from "../../src/shared/time/clock.js";
import { InMemoryEvaluationReportRepository } from "./in-memory-evaluation-report.repository.js";
import { InMemoryMemoryRecordRepository } from "./in-memory-memory-record.repository.js";
import { InMemoryPromptImprovementSuggestionRepository } from "./in-memory-prompt-improvement-suggestion.repository.js";
import { InMemoryPromptRepository } from "./in-memory-prompt.repository.js";

const fixedClock: Clock = {
  now: () => new Date("2026-04-16T00:00:00.000Z")
};

describe("SuggestPromptImprovementsUseCase", () => {
  it("suggests strengthening source citation when source coverage is weak", async () => {
    const prompts = new InMemoryPromptRepository();
    const memories = new InMemoryMemoryRecordRepository();
    const evaluations = new InMemoryEvaluationReportRepository();
    const suggestions = new InMemoryPromptImprovementSuggestionRepository();
    const prompt = await new CreatePromptVersionUseCase(prompts, fixedClock).execute({
      agentType: "writer",
      content: "Write sourced article.",
      createdBy: "user_1"
    });
    await new ActivatePromptVersionUseCase(prompts, fixedClock).execute(prompt.id);
    await memories.save(
      MemoryRecord.create({
        id: "memory_1",
        type: "strategic",
        title: "Strategic learning",
        summary: "Source coverage needs improvement.",
        observations: ["Low source coverage."],
        recommendations: ["Add explicit source citation instruction."],
        evidenceIds: ["eval_1"],
        createdAt: fixedClock.now()
      })
    );
    await evaluations.save(
      EvaluationReport.create({
        id: "eval_1",
        runId: "run_1",
        draftDocumentId: "draft_1",
        approved: false,
        decision: "needs_revision",
        scoreGlobal: 7,
        criteria: {
          factualAccuracy: 7,
          sourceCoverage: 6.8,
          promptCompliance: 8,
          clarity: 8,
          toneMatch: 8,
          completeness: 8
        },
        blockingIssues: [],
        revisionInstructions: ["Add sources."],
        createdAt: fixedClock.now()
      })
    );

    const useCase = new SuggestPromptImprovementsUseCase(prompts, memories, evaluations, suggestions, fixedClock);
    const output = await useCase.execute({ agentType: "writer" });

    expect(output.length).toBeGreaterThan(0);
    expect(output[0]?.toJSON().status).toBe("pending");
    expect(output[0]?.toJSON().proposedChange).toContain("source");
    expect((await suggestions.listByStatus("pending", 10)).length).toBeGreaterThan(0);
  });
});
