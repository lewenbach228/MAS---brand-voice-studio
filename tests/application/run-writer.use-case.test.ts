import { describe, expect, it } from "vitest";
import { RunWriterUseCase } from "../../src/application/use-cases/run-writer.use-case.js";
import { RunFactCheckUseCase } from "../../src/application/use-cases/run-fact-check.use-case.js";
import { ActivatePromptVersionUseCase } from "../../src/application/use-cases/activate-prompt-version.use-case.js";
import { CreatePromptVersionUseCase } from "../../src/application/use-cases/create-prompt-version.use-case.js";
import { ResearchPacket } from "../../src/domain/entities/research-packet.js";
import type { Clock } from "../../src/shared/time/clock.js";
import { FakeWriterPort } from "./fake-writer.port.js";
import { InMemoryDraftDocumentRepository } from "./in-memory-draft-document.repository.js";
import { InMemoryFactCheckReportRepository } from "./in-memory-fact-check-report.repository.js";
import { InMemoryPromptRepository } from "./in-memory-prompt.repository.js";
import { InMemoryResearchPacketRepository } from "./in-memory-research-packet.repository.js";

const fixedClock: Clock = {
  now: () => new Date("2026-04-16T00:00:00.000Z")
};

describe("RunWriterUseCase", () => {
  it("creates a sourced draft from a research packet and approved fact-check report", async () => {
    const prompts = new InMemoryPromptRepository();
    const researchPackets = new InMemoryResearchPacketRepository();
    const factReports = new InMemoryFactCheckReportRepository();
    const drafts = new InMemoryDraftDocumentRepository();
    const prompt = await new CreatePromptVersionUseCase(prompts, fixedClock).execute({
      agentType: "writer",
      content: "Write only from sourced facts.",
      createdBy: "user_1"
    });
    await new ActivatePromptVersionUseCase(prompts, fixedClock).execute(prompt.id);

    const packet = ResearchPacket.create({
      id: "research_1",
      runId: "run_1",
      topic: "Mercato football",
      facts: [
        {
          claim: "Official source confirmed context.",
          sourceIds: ["src_1"],
          sourceUrls: ["https://example.com"],
          confidence: 0.9
        }
      ],
      conflicts: [],
      unknowns: [],
      retrievedAt: fixedClock.now()
    });
    await researchPackets.save(packet);
    await new RunFactCheckUseCase(researchPackets, factReports, fixedClock).execute({
      researchPacketId: packet.id,
      enabled: true
    });

    const useCase = new RunWriterUseCase(
      prompts,
      researchPackets,
      factReports,
      new FakeWriterPort(),
      drafts,
      fixedClock
    );
    const draft = await useCase.execute({
      researchPacketId: packet.id,
      format: "linkedin_post",
      requireApprovedFactCheck: true
    });

    expect(draft.toJSON().status).toBe("draft");
    expect(draft.toJSON().sourceUrls).toEqual(["https://example.com"]);
    expect(await drafts.findById(draft.id)).not.toBeNull();
  });

  it("still creates a draft with warnings when fact-check is not approved", async () => {
    const prompts = new InMemoryPromptRepository();
    const researchPackets = new InMemoryResearchPacketRepository();
    const factReports = new InMemoryFactCheckReportRepository();
    const drafts = new InMemoryDraftDocumentRepository();
    const prompt = await new CreatePromptVersionUseCase(prompts, fixedClock).execute({
      agentType: "writer",
      content: "Write only from sourced facts.",
      createdBy: "user_1"
    });
    await new ActivatePromptVersionUseCase(prompts, fixedClock).execute(prompt.id);

    const packet = ResearchPacket.create({
      id: "research_2",
      runId: "run_2",
      topic: "Mercato football",
      facts: [
        {
          claim: "Rumor source mentions the topic, but it is not confirmed.",
          sourceIds: ["src_1"],
          sourceUrls: ["https://example.com"],
          confidence: 0.3
        }
      ],
      conflicts: [],
      unknowns: [],
      retrievedAt: fixedClock.now()
    });
    await researchPackets.save(packet);
    await new RunFactCheckUseCase(researchPackets, factReports, fixedClock).execute({
      researchPacketId: packet.id,
      enabled: true
    });

    const useCase = new RunWriterUseCase(
      prompts,
      researchPackets,
      factReports,
      new FakeWriterPort(),
      drafts,
      fixedClock
    );
    const draft = await useCase.execute({
      researchPacketId: packet.id,
      format: "linkedin_post",
      requireApprovedFactCheck: true
    });

    expect(draft.toJSON().status).toBe("draft");
    expect(draft.toJSON().warnings.length).toBeGreaterThan(0);
    expect(
      draft.toJSON().warnings.some((warning) => warning.includes("Fact-check non approuve"))
    ).toBe(true);
  });

  it("returns a blocked draft instead of throwing when research produced no source URLs", async () => {
    const prompts = new InMemoryPromptRepository();
    const researchPackets = new InMemoryResearchPacketRepository();
    const factReports = new InMemoryFactCheckReportRepository();
    const drafts = new InMemoryDraftDocumentRepository();
    const prompt = await new CreatePromptVersionUseCase(prompts, fixedClock).execute({
      agentType: "writer",
      content: "Write only from sourced facts.",
      createdBy: "user_1"
    });
    await new ActivatePromptVersionUseCase(prompts, fixedClock).execute(prompt.id);

    const packet = ResearchPacket.create({
      id: "research_3",
      runId: "run_3",
      topic: "Manchester United defaite contre Liverpool",
      facts: [],
      conflicts: [],
      unknowns: ["Aucun claim exploitable n'a ete extrait depuis les sources consultees."],
      retrievedAt: fixedClock.now()
    });
    await researchPackets.save(packet);

    const useCase = new RunWriterUseCase(
      prompts,
      researchPackets,
      factReports,
      new FakeWriterPort(),
      drafts,
      fixedClock
    );
    const draft = await useCase.execute({
      researchPacketId: packet.id,
      format: "linkedin_post",
      requireApprovedFactCheck: true
    });

    expect(draft.toJSON().status).toBe("blocked");
    expect(draft.toJSON().title).toBe("Draft blocked by missing source evidence");
    expect(draft.toJSON().warnings.some((warning) => warning.includes("Aucune URL source exploitable"))).toBe(true);
  });
});
