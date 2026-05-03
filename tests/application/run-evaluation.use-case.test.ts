import { describe, expect, it } from "vitest";
import { RunEvaluationUseCase } from "../../src/application/use-cases/run-evaluation.use-case.js";
import { ActivatePromptVersionUseCase } from "../../src/application/use-cases/activate-prompt-version.use-case.js";
import { CreatePromptVersionUseCase } from "../../src/application/use-cases/create-prompt-version.use-case.js";
import { DraftDocument } from "../../src/domain/entities/draft-document.js";
import type { Clock } from "../../src/shared/time/clock.js";
import { FakeEvaluatorPort } from "./fake-evaluator.port.js";
import { InMemoryDraftDocumentRepository } from "./in-memory-draft-document.repository.js";
import { InMemoryEvaluationReportRepository } from "./in-memory-evaluation-report.repository.js";
import { InMemoryPromptRepository } from "./in-memory-prompt.repository.js";

const fixedClock: Clock = {
  now: () => new Date("2026-04-16T00:00:00.000Z")
};

describe("RunEvaluationUseCase", () => {
  it("approves a complete sourced draft", async () => {
    const prompts = new InMemoryPromptRepository();
    const drafts = new InMemoryDraftDocumentRepository();
    const reports = new InMemoryEvaluationReportRepository();
    const prompt = await new CreatePromptVersionUseCase(prompts, fixedClock).execute({
      agentType: "evaluator",
      content: "Evaluate factuality, clarity and source coverage.",
      createdBy: "user_1"
    });
    await new ActivatePromptVersionUseCase(prompts, fixedClock).execute(prompt.id);

    const draft = DraftDocument.create({
      id: "draft_1",
      runId: "run_1",
      researchPacketId: "research_1",
      promptVersionId: "prompt_writer_1",
      status: "draft",
      title: "Mercato football",
      format: "linkedin_post",
      sections: [
        {
          title: "Ce que l'on sait",
          content:
            "Official source confirmed context for this subject with enough sourced detail to support a concise article."
        },
        {
          title: "Ce qui reste incertain",
          content: "Dates and exact scope remain to be checked before publication."
        }
      ],
      sourceUrls: ["https://example.com"],
      warnings: [],
      createdAt: fixedClock.now()
    });
    await drafts.save(draft);

    const useCase = new RunEvaluationUseCase(prompts, drafts, new FakeEvaluatorPort(), reports, fixedClock);
    const report = await useCase.execute({ draftDocumentId: draft.id });

    expect(report.toJSON().approved).toBe(true);
    expect(report.toJSON().decision).toBe("approved");
    expect(await reports.findByDraftDocumentId(draft.id)).not.toBeNull();
  });

  it("requires revision for a blocked draft", async () => {
    const prompts = new InMemoryPromptRepository();
    const drafts = new InMemoryDraftDocumentRepository();
    const reports = new InMemoryEvaluationReportRepository();
    const prompt = await new CreatePromptVersionUseCase(prompts, fixedClock).execute({
      agentType: "evaluator",
      content: "Evaluate factuality, clarity and source coverage.",
      createdBy: "user_1"
    });
    await new ActivatePromptVersionUseCase(prompts, fixedClock).execute(prompt.id);

    const draft = DraftDocument.create({
      id: "draft_2",
      runId: "run_2",
      researchPacketId: "research_2",
      promptVersionId: "prompt_writer_1",
      status: "blocked",
      title: "Draft blocked by fact-check",
      format: "linkedin_post",
      sections: [{ title: "Fact-check required", content: "The draft is blocked." }],
      sourceUrls: [],
      warnings: ["Fact-check failed."],
      createdAt: fixedClock.now()
    });
    await drafts.save(draft);

    const useCase = new RunEvaluationUseCase(prompts, drafts, new FakeEvaluatorPort(), reports, fixedClock);
    const report = await useCase.execute({ draftDocumentId: draft.id });

    expect(report.toJSON().approved).toBe(false);
    expect(report.toJSON().blockingIssues.length).toBeGreaterThan(0);
  });
});
