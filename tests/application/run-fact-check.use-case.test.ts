import { describe, expect, it } from "vitest";
import { RunFactCheckUseCase } from "../../src/application/use-cases/run-fact-check.use-case.js";
import { ResearchPacket } from "../../src/domain/entities/research-packet.js";
import type { Clock } from "../../src/shared/time/clock.js";
import { InMemoryFactCheckReportRepository } from "./in-memory-fact-check-report.repository.js";
import { InMemoryResearchPacketRepository } from "./in-memory-research-packet.repository.js";

const fixedClock: Clock = {
  now: () => new Date("2026-04-16T00:00:00.000Z")
};

describe("RunFactCheckUseCase", () => {
  it("approves a sourced high-confidence research packet", async () => {
    const packets = new InMemoryResearchPacketRepository();
    const reports = new InMemoryFactCheckReportRepository();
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
    await packets.save(packet);

    const useCase = new RunFactCheckUseCase(packets, reports, fixedClock);
    const report = await useCase.execute({
      researchPacketId: packet.id,
      enabled: true
    });

    expect(report.toJSON().approved).toBe(true);
    expect(report.toJSON().verifiedClaims.length).toBe(1);
    expect(await reports.findByResearchPacketId(packet.id)).not.toBeNull();
  });

  it("records a disabled fact-check report without blocking the run", async () => {
    const packets = new InMemoryResearchPacketRepository();
    const reports = new InMemoryFactCheckReportRepository();
    const packet = ResearchPacket.create({
      id: "research_2",
      runId: "run_2",
      topic: "Mercato football",
      facts: [
        {
          claim: "Rumor source mentions the topic.",
          sourceIds: ["src_1"],
          sourceUrls: ["https://example.com"],
          confidence: 0.3
        }
      ],
      conflicts: [],
      unknowns: ["No official confirmation."],
      retrievedAt: fixedClock.now()
    });
    await packets.save(packet);

    const useCase = new RunFactCheckUseCase(packets, reports, fixedClock);
    const report = await useCase.execute({
      researchPacketId: packet.id,
      enabled: false
    });

    expect(report.toJSON().enabled).toBe(false);
    expect(report.toJSON().approved).toBe(true);
    expect(report.toJSON().score).toBe(0);
  });

  it("flags low-confidence claims when enabled", async () => {
    const packets = new InMemoryResearchPacketRepository();
    const reports = new InMemoryFactCheckReportRepository();
    const packet = ResearchPacket.create({
      id: "research_3",
      runId: "run_3",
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
      unknowns: ["No official confirmation."],
      retrievedAt: fixedClock.now()
    });
    await packets.save(packet);

    const useCase = new RunFactCheckUseCase(packets, reports, fixedClock);
    const report = await useCase.execute({
      researchPacketId: packet.id,
      enabled: true
    });

    expect(report.toJSON().approved).toBe(false);
    expect(report.toJSON().issues.length).toBeGreaterThan(0);
    expect(report.toJSON().unsupportedClaims.length).toBe(1);
  });
});
