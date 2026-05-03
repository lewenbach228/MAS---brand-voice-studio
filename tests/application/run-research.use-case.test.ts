import { describe, expect, it } from "vitest";
import type { ResearchCollectorPort } from "../../src/application/ports/research-collector.port.js";
import { NoActiveSourcesError, RunResearchUseCase } from "../../src/application/use-cases/run-research.use-case.js";
import { Source } from "../../src/domain/entities/source.js";
import { SourceReliability } from "../../src/domain/value-objects/source-reliability.js";
import type { Clock } from "../../src/shared/time/clock.js";
import { InMemoryResearchPacketRepository } from "./in-memory-research-packet.repository.js";
import { InMemorySourceRepository } from "./in-memory-source.repository.js";

const fixedClock: Clock = {
  now: () => new Date("2026-04-16T00:00:00.000Z")
};

const collector: ResearchCollectorPort = {
  async collect({ source, topic }) {
    return [
      {
        claim: `${source.toJSON().name} confirmed context for ${topic}.`,
        sourceUrl: source.url,
        confidence: 0.9,
        observedAt: fixedClock.now()
      }
    ];
  }
};

describe("RunResearchUseCase", () => {
  it("creates and persists a research packet from active sources", async () => {
    const sources = new InMemorySourceRepository();
    const packets = new InMemoryResearchPacketRepository();
    const source = Source.create({
      id: "src_1",
      url: "https://example.com/source",
      name: "Example Source",
      type: "official",
      status: "active",
      topics: ["football"],
      language: "fr",
      reliabilityScore: SourceReliability.create(9),
      freshnessScore: SourceReliability.create(8),
      accessMethod: "scraping",
      createdAt: fixedClock.now()
    });

    await sources.saveSource(source);

    const useCase = new RunResearchUseCase(sources, collector, packets, fixedClock);
    const packet = await useCase.execute({
      topic: "Mercato football"
    });

    expect(packet.toJSON().facts.length).toBe(1);
    expect(packet.toJSON().facts[0]?.sourceUrls).toEqual(["https://example.com/source"]);
    expect(await packets.findById(packet.id)).not.toBeNull();
  });

  it("fails clearly when no active source is available", async () => {
    const sources = new InMemorySourceRepository();
    const packets = new InMemoryResearchPacketRepository();
    const useCase = new RunResearchUseCase(sources, collector, packets, fixedClock);

    await expect(useCase.execute({ topic: "Mercato football" })).rejects.toThrow(NoActiveSourcesError);
  });

  it("can build a research packet from direct source text without any active source", async () => {
    const sources = new InMemorySourceRepository();
    const packets = new InMemoryResearchPacketRepository();
    const inlineCollector: ResearchCollectorPort = {
      async collect({ sourceText }) {
        return [
          {
            claim: sourceText ?? "",
            sourceUrl: "https://local.source/input",
            confidence: 0.82,
            observedAt: fixedClock.now()
          }
        ];
      }
    };

    const useCase = new RunResearchUseCase(sources, inlineCollector, packets, fixedClock);
    const packet = await useCase.execute({
      topic: "Brand rewrite",
      sourceText: "Une plateforme centralise les operations et reduit les erreurs."
    });

    expect(packet.toJSON().facts.length).toBe(1);
    expect(packet.toJSON().facts[0]?.sourceUrls).toEqual(["https://local.source/input"]);
  });
});
