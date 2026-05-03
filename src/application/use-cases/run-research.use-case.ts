import { Source } from "../../domain/entities/source.js";
import { ResearchPacket, type ResearchConflict, type ResearchFact } from "../../domain/entities/research-packet.js";
import { SourceReliability } from "../../domain/value-objects/source-reliability.js";
import { createId } from "../../shared/ids/create-id.js";
import type { Clock } from "../../shared/time/clock.js";
import type { ResearchCollectorPort } from "../ports/research-collector.port.js";
import type { ResearchPacketRepository } from "../ports/research-packet.repository.js";
import type { SourceRepository } from "../ports/source.repository.js";

export type RunResearchInput = {
  readonly topic: string;
  readonly runId?: string;
  readonly maxSources?: number;
  readonly articleUrl?: string;
  readonly videoUrl?: string;
  readonly articleTitle?: string;
  readonly sourceText?: string;
};

export class NoActiveSourcesError extends Error {
  constructor() {
    super("No active sources available for research.");
  }
}

export class RunResearchUseCase {
  constructor(
    private readonly sources: SourceRepository,
    private readonly collector: ResearchCollectorPort,
    private readonly packets: ResearchPacketRepository,
    private readonly clock: Clock
  ) {}

  async execute(input: RunResearchInput): Promise<ResearchPacket> {
    const usesDirectSource = Boolean(input.articleUrl || input.videoUrl || input.sourceText);
    const activeSources = usesDirectSource
      ? []
      : (await this.sources.listSources("active")).slice(0, input.maxSources ?? 8);

    if (!usesDirectSource && activeSources.length === 0) {
      throw new NoActiveSourcesError();
    }

    const sourcesToQuery = usesDirectSource
      ? [createAdHocSourceFromInput(input.articleUrl ?? input.videoUrl, this.clock.now())]
      : activeSources;

    const collectedClaims = (
      await Promise.all(
        sourcesToQuery.map(async (source) => {
          const claims = await this.collector.collect({
            topic: input.topic,
            source,
            articleUrl: input.articleUrl,
            videoUrl: input.videoUrl,
            articleTitle: input.articleTitle,
            sourceText: input.sourceText
          });

          return claims.map((claim) => ({
            ...claim,
            sourceId: source.id
          }));
        })
      )
    ).flat();

    const facts = mergeClaims(collectedClaims);
    const conflicts = detectConflicts(facts);
    const collectorFailure = this.collector.getLastFailure?.() ?? null;
    const unknowns = buildUnknowns(facts, collectorFailure);

    const packet = ResearchPacket.create({
      id: createId("research"),
      runId: input.runId ?? createId("run"),
      topic: input.topic,
      facts,
      conflicts,
      unknowns,
      retrievedAt: this.clock.now()
    });

    await this.packets.save(packet);

    return packet;
  }
}

type ClaimWithSource = {
  readonly claim: string;
  readonly sourceUrl: string;
  readonly sourceId: string;
  readonly confidence: number;
};

function mergeClaims(claims: readonly ClaimWithSource[]): readonly ResearchFact[] {
  const byClaim = new Map<string, ClaimWithSource[]>();

  for (const claim of claims) {
    const key = normalizeClaim(claim.claim);
    byClaim.set(key, [...(byClaim.get(key) ?? []), claim]);
  }

  return Array.from(byClaim.values()).map((matches) => ({
    claim: matches[0]?.claim ?? "",
    sourceIds: unique(matches.map((claim) => claim.sourceId)),
    sourceUrls: unique(matches.map((claim) => claim.sourceUrl)),
    confidence: roundConfidence(matches.reduce((sum, claim) => sum + claim.confidence, 0) / matches.length)
  }));
}

function detectConflicts(facts: readonly ResearchFact[]): readonly ResearchConflict[] {
  const hasConfirmed = facts.some((fact) => /confirm|official|announced|publie|publiee/i.test(fact.claim));
  const hasUnconfirmed = facts.some((fact) => /rumor|rumeur|unconfirmed|not confirmed|pas confirme/i.test(fact.claim));

  if (!hasConfirmed || !hasUnconfirmed) {
    return [];
  }

  return [
    {
      claim: "Les sources divergent sur le niveau de confirmation du sujet.",
      sourceUrls: unique(facts.flatMap((fact) => fact.sourceUrls)),
      explanation: "Certaines sources presentent l'information comme confirmee tandis que d'autres la qualifient encore d'incertaine."
    }
  ];
}

function buildUnknowns(
  facts: readonly ResearchFact[],
  collectorFailure?: { readonly reason?: string; readonly statusCode?: number; readonly message: string } | null
): readonly string[] {
  const unknowns: string[] = [];

  if (facts.length === 0) {
    if (collectorFailure?.reason === "http_error" && collectorFailure.statusCode === 406) {
      unknowns.push("Le site source bloque le scraping automatique (HTTP 406 Not Acceptable).");
    } else if (collectorFailure?.reason === "timeout") {
      unknowns.push("Le site source a expire avant que le contenu puisse etre recupere.");
    } else if (collectorFailure?.reason === "too_short") {
      unknowns.push("La page source ne contient pas assez de texte exploitable pour extraire des claims.");
    } else if (collectorFailure?.message) {
      unknowns.push(collectorFailure.message);
    } else {
      unknowns.push("Aucun claim exploitable n'a ete extrait depuis les sources consultees.");
    }
  }

  return unknowns;
}

function normalizeClaim(claim: string): string {
  return claim.trim().toLowerCase().replace(/\s+/g, " ");
}

function unique(values: readonly string[]): readonly string[] {
  return Array.from(new Set(values));
}

function roundConfidence(value: number): number {
  return Number(Math.max(0, Math.min(1, value)).toFixed(2));
}

function getDomain(value: string): string {
  try {
    return new URL(value).hostname.replace(/^www\./, "").toLowerCase();
  } catch {
    return value.trim().toLowerCase();
  }
}

function createAdHocSourceFromInput(referenceUrl: string | undefined, now: Date): Source {
  const url = referenceUrl?.trim() || "https://local.source/input";
  const domain = getDomain(url);

  return Source.create({
    id: `src_url_${domain.replace(/[^a-z0-9]+/gi, "_")}`,
    url,
    name: domain,
    type: "media",
    status: "active",
    topics: ["content_rewrite"],
    language: "unknown",
    reliabilityScore: SourceReliability.create(6),
    freshnessScore: SourceReliability.create(6),
    accessMethod: "manual",
    scrapeArticleLimit: 1,
    createdAt: now,
    lastReviewedAt: now
  });
}
