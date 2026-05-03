import type {
  CollectedClaim,
  ResearchCollectionFailure,
  ResearchCollectionRequest,
  ResearchCollectorPort
} from "../../src/application/ports/research-collector.port.js";

export class FakeResearchCollectorPort implements ResearchCollectorPort {
  private lastFailure: ResearchCollectionFailure | null = null;

  async collect(request: ResearchCollectionRequest): Promise<readonly CollectedClaim[]> {
    this.lastFailure = null;
    const source = request.source.toJSON();
    const topic = request.articleTitle?.trim() || request.topic.trim();
    const baseConfidence = confidenceFromSourceType(source.type);
    const sourceUrl = request.articleUrl ?? request.videoUrl ?? source.url;
    const observedAt = new Date();

    if (request.sourceText?.trim()) {
      return [
        {
          claim: `Source content discusses ${topic}.`,
          sourceUrl,
          confidence: 0.84,
          observedAt
        },
        {
          claim: `The supplied source text should be rewritten without inventing details beyond the original content.`,
          sourceUrl,
          confidence: 0.8,
          observedAt
        }
      ];
    }

    if (source.type === "official" || source.type === "api") {
      return [
        {
          claim: `Official source ${source.name} has relevant information about ${topic}.`,
          sourceUrl,
          confidence: Math.min(0.95, baseConfidence),
          observedAt
        },
        {
          claim: `The topic ${topic} should be treated as confirmed only when the official source explicitly announced it.`,
          sourceUrl,
          confidence: 0.88,
          observedAt
        }
      ];
    }

    if (source.type === "database") {
      return [
        {
          claim: `Database ${source.name} provides structured context for ${topic}.`,
          sourceUrl,
          confidence: baseConfidence,
          observedAt
        },
        {
          claim: `Statistics related to ${topic} require cross-checking against primary sources.`,
          sourceUrl,
          confidence: 0.76,
          observedAt
        }
      ];
    }

    if (source.type === "social" || source.type === "forum") {
      return [
        {
          claim: `Rumor source ${source.name} mentions ${topic}, but the information is not confirmed.`,
          sourceUrl,
          confidence: baseConfidence,
          observedAt
        }
      ];
    }

    return [
      {
        claim: `Editorial source ${source.name} covers ${topic} with contextual reporting.`,
        sourceUrl,
        confidence: baseConfidence,
        observedAt
      }
    ];
  }

  getLastFailure(): ResearchCollectionFailure | null {
    return this.lastFailure;
  }
}

function confidenceFromSourceType(type: string): number {
  if (type === "official" || type === "api") {
    return 0.9;
  }

  if (type === "database") {
    return 0.82;
  }

  if (type === "media") {
    return 0.74;
  }

  if (type === "blog") {
    return 0.58;
  }

  return 0.42;
}
