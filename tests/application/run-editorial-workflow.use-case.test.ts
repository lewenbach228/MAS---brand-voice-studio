import { describe, expect, it } from "vitest";
import { RunEditorialWorkflowUseCase } from "../../src/application/use-cases/run-editorial-workflow.use-case.js";
import { ActivatePromptVersionUseCase } from "../../src/application/use-cases/activate-prompt-version.use-case.js";
import { CreatePromptVersionUseCase } from "../../src/application/use-cases/create-prompt-version.use-case.js";
import { Source } from "../../src/domain/entities/source.js";
import { SourceReliability } from "../../src/domain/value-objects/source-reliability.js";
import type { Clock } from "../../src/shared/time/clock.js";
import { FakeEvaluatorPort } from "./fake-evaluator.port.js";
import { FakeResearchCollectorPort } from "./fake-research-collector.port.js";
import { FakeWriterPort } from "./fake-writer.port.js";
import { InMemoryAgentRunRepository } from "./in-memory-agent-run.repository.js";
import { InMemoryDraftDocumentRepository } from "./in-memory-draft-document.repository.js";
import { InMemoryEvaluationReportRepository } from "./in-memory-evaluation-report.repository.js";
import { InMemoryFactCheckReportRepository } from "./in-memory-fact-check-report.repository.js";
import { InMemoryPromptRepository } from "./in-memory-prompt.repository.js";
import { InMemoryResearchPacketRepository } from "./in-memory-research-packet.repository.js";
import { InMemorySourceRepository } from "./in-memory-source.repository.js";

const fixedClock: Clock = {
  now: () => new Date("2026-04-16T00:00:00.000Z")
};

describe("RunEditorialWorkflowUseCase", () => {
  it("runs the editorial workflow and approves a sourced draft", async () => {
    const deps = await createWorkflowDeps();
    const useCase = createWorkflow(deps);

    const output = await useCase.execute({
      topic: "Mercato football",
      factCheckEnabled: true,
      maxRevisionCycles: 1
    });

    expect(output.run.status).toBe("approved");
    expect(output.researchPacket).toBeDefined();
    expect(output.factCheckReport?.toJSON().enabled).toBe(true);
    expect(output.finalDraft?.toJSON().status).toBe("draft");
    expect(output.evaluationReports.at(-1)?.toJSON().approved).toBe(true);
  });

  it("skips fact-check when disabled and records the skipped step", async () => {
    const deps = await createWorkflowDeps();
    const useCase = createWorkflow(deps);

    const output = await useCase.execute({
      topic: "Mercato football",
      factCheckEnabled: false,
      maxRevisionCycles: 1
    });

    const factCheckStep = output.run.toJSON().steps.find((step) => step.name === "Fact-check Agent");

    expect(output.run.status).toBe("approved");
    expect(output.factCheckReport).toBeUndefined();
    expect(factCheckStep?.status).toBe("skipped");
  });

  it("supports article URL as the primary input", async () => {
    const deps = await createWorkflowDeps();
    const useCase = createWorkflow(deps);

    const output = await useCase.execute({
      articleUrl: "https://example.com/match-report",
      articleTitle: "Liverpool vs Manchester United match report",
      format: "linkedin_post",
      factCheckEnabled: true,
      maxRevisionCycles: 1
    });

    expect(output.run.status).toBe("approved");
    expect(output.run.toJSON().topic).toBe("Liverpool vs Manchester United match report");
    expect(output.researchPacket?.toJSON().facts[0]?.sourceUrls[0]).toBe("https://example.com/match-report");
    expect(output.finalDraft?.toJSON().sourceUrls[0]).toBe("https://example.com/match-report");
  });
});

async function createWorkflowDeps() {
  const prompts = new InMemoryPromptRepository();
  const createPrompt = new CreatePromptVersionUseCase(prompts, fixedClock);
  const activatePrompt = new ActivatePromptVersionUseCase(prompts, fixedClock);

  const writerPrompt = await createPrompt.execute({
    agentType: "writer",
    content: "Write only from sourced facts.",
    createdBy: "user_1"
  });
  const evaluatorPrompt = await createPrompt.execute({
    agentType: "evaluator",
    content: "Evaluate factuality, source coverage and clarity.",
    createdBy: "user_1"
  });

  await activatePrompt.execute(writerPrompt.id);
  await activatePrompt.execute(evaluatorPrompt.id);

  const sources = new InMemorySourceRepository();
  await sources.saveSource(
    Source.create({
      id: "src_1",
      url: "https://example.com/source",
      name: "Official Source",
      type: "official",
      status: "active",
      topics: ["football"],
      language: "en",
      reliabilityScore: SourceReliability.create(9),
      freshnessScore: SourceReliability.create(8),
      accessMethod: "scraping",
      createdAt: fixedClock.now()
    })
  );

  return {
    agentRuns: new InMemoryAgentRunRepository(),
    prompts,
    sources,
    researchPackets: new InMemoryResearchPacketRepository(),
    factCheckReports: new InMemoryFactCheckReportRepository(),
    drafts: new InMemoryDraftDocumentRepository(),
    evaluationReports: new InMemoryEvaluationReportRepository()
  };
}

function createWorkflow(deps: Awaited<ReturnType<typeof createWorkflowDeps>>) {
  return new RunEditorialWorkflowUseCase(
    deps.agentRuns,
    deps.prompts,
    deps.sources,
    new FakeResearchCollectorPort(),
    deps.researchPackets,
    deps.factCheckReports,
    new FakeWriterPort(),
    deps.drafts,
    new FakeEvaluatorPort(),
    deps.evaluationReports,
    fixedClock
  );
}
