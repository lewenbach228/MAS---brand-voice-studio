import type {
  CollectedClaim,
  ResearchCollectionFailure,
  ResearchCollectionRequest,
  ResearchCollectorPort
} from "../../application/ports/research-collector.port.js";
import { GeminiClient } from "../ai/gemini-client.js";
import { GoogleNewsRssClient } from "./google-news-rss.js";
import { SourcePageFetcher, type SourcePageSnapshot } from "./source-page-fetcher.js";

type GeminiResearchResponse = {
  readonly claims: readonly {
    readonly claim: string;
    readonly confidence: number;
  }[];
};

export class GeminiResearchCollectorPort implements ResearchCollectorPort {
  private lastFailure: ResearchCollectionFailure | null = null;

  constructor(
    private readonly client: GeminiClient,
    private readonly model: string,
    private readonly fetcher: SourcePageFetcher,
    private readonly news: GoogleNewsRssClient
  ) {}

  async collect(request: ResearchCollectionRequest): Promise<readonly CollectedClaim[]> {
    this.lastFailure = null;
    const source = request.source.toJSON();
    const referenceUrl = request.articleUrl ?? request.videoUrl ?? source.url;

    if (request.sourceText?.trim()) {
      return extractClaimsFromSourceText(request.sourceText, referenceUrl);
    }

    const snapshot = await this.fetchRelevantPage(request);

    if (!snapshot) {
      return [];
    }

    let output: GeminiResearchResponse;

    try {
      output = await this.client.generateJson<GeminiResearchResponse>({
        model: this.model,
        prompt: buildPrompt(request, snapshot),
        temperature: 0.1,
        schema: {
          type: "object",
          properties: {
            claims: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  claim: { type: "string" },
                  confidence: { type: "number" }
                },
                required: ["claim", "confidence"]
              }
            }
          },
          required: ["claims"]
        }
      });
    } catch {
      this.lastFailure = {
        stage: "claim_extraction",
        message: "LLM extraction returned no usable structured claims.",
        sourceUrl: referenceUrl
      };
      return [];
    }

    return output.claims
      .map((claim) => ({
        claim: claim.claim.trim(),
        sourceUrl: snapshot.finalUrl || source.url,
        confidence: Number(Math.max(0, Math.min(1, claim.confidence)).toFixed(2)),
        observedAt: snapshot.fetchedAt
      }))
      .filter((claim) => claim.claim.length > 0);
  }

  getLastFailure(): ResearchCollectionFailure | null {
    return this.lastFailure;
  }

  private async fetchRelevantPage(request: ResearchCollectionRequest): Promise<SourcePageSnapshot | null> {
    const referenceUrl = request.articleUrl ?? request.videoUrl ?? request.source.toJSON().url;

    if (request.sourceText?.trim()) {
      return {
        finalUrl: referenceUrl,
        contentType: "text/plain",
        fetchedAt: new Date(),
        text: request.sourceText.trim().slice(0, 12000)
      };
    }

    if (request.articleUrl) {
      const snapshot = await this.fetcher.fetchUrl(request.articleUrl);
      if (!snapshot) {
        const failure = this.fetcher.getLastFailure();
        this.lastFailure = {
          stage: "fetch",
          message: failure?.message ?? "Source page could not be fetched.",
          sourceUrl: request.articleUrl,
          statusCode: failure?.statusCode,
          reason: failure?.reason
        };
      }
      return snapshot;
    }

    const sourceData = request.source.toJSON();
    const domain = getDomain(sourceData.url);
    const maxArticles = sourceData.scrapeArticleLimit ?? 3;
    const queries = [
      `${request.topic} ${sourceData.name}`,
      `${request.topic} site:${domain}`
    ];

    for (const query of queries) {
      const items = await this.news.search(query, sourceData.language);
      const matches = items.filter((item) => {
        const publisherDomain = getDomain(item.publisherUrl);
        return publisherDomain === domain || item.publisherName.toLowerCase() === sourceData.name.toLowerCase();
      });

      for (const match of matches.slice(0, maxArticles)) {
        const snapshot = await this.fetcher.fetchUrl(match.articleUrl);
        if (snapshot) {
          return snapshot;
        }
      }
    }

    const fallback = await this.fetcher.fetch(request.source);
    if (!fallback) {
      const failure = this.fetcher.getLastFailure();
      this.lastFailure = {
        stage: "fetch",
        message: failure?.message ?? "Source page could not be fetched.",
        sourceUrl: sourceData.url,
        statusCode: failure?.statusCode,
        reason: failure?.reason
      };
    }
    return fallback;
  }
}

function buildPrompt(request: ResearchCollectionRequest, snapshot: SourcePageSnapshot): string {
  return [
    "You are the Research Agent for an editorial rewriting workflow.",
    "Use only the fetched page content and the source metadata provided below.",
    "Do not invent facts, dates, figures, entities, outcomes, or quotes.",
    "If the page does not clearly confirm something, say it is unconfirmed.",
    "Prefer explicit, attributed claims over interpretation.",
    "If the fetched page is not relevant to the requested topic, return an empty claims array.",
    "Return strict JSON only.",
    "",
    `Topic: ${request.topic}`,
    request.articleTitle ? `Article title: ${request.articleTitle}` : "",
    request.videoUrl ? `Video URL: ${request.videoUrl}` : "",
    "Source metadata:",
    JSON.stringify(request.source.toJSON(), null, 2),
    "",
    `Fetched URL: ${snapshot.finalUrl}`,
    `Content type: ${snapshot.contentType}`,
    "",
    "Fetched page text excerpt:",
    snapshot.text,
    "",
    "Generate between 1 and 5 concise claims grounded in the fetched text."
  ].join("\n");
}

function getDomain(value: string): string {
  return new URL(value).hostname.replace(/^www\./, "").toLowerCase();
}

function extractClaimsFromSourceText(sourceText: string, sourceUrl: string): readonly CollectedClaim[] {
  const sentences = sourceText
    .split(/(?<=[.!?])\s+/)
    .map((sentence) => sentence.trim())
    .filter((sentence) => sentence.length >= 25)
    .slice(0, 5);

  const fallback = sourceText.trim().replace(/\s+/g, " ").slice(0, 220);
  const claims = (sentences.length > 0 ? sentences : [fallback]).filter((claim) => claim.length > 0);
  const observedAt = new Date();

  return claims.map((claim) => ({
    claim,
    sourceUrl,
    confidence: 0.82,
    observedAt
  }));
}
