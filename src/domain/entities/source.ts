import type { SourceReliability } from "../value-objects/source-reliability.js";

export const sourceStatuses = ["pending", "active", "paused", "rejected", "archived"] as const;
export type SourceStatus = (typeof sourceStatuses)[number];

export const sourceTypes = ["official", "media", "database", "social", "forum", "blog", "api"] as const;
export type SourceType = (typeof sourceTypes)[number];

export type SourceProps = {
  readonly id: string;
  readonly url: string;
  readonly name: string;
  readonly type: SourceType;
  readonly status: SourceStatus;
  readonly topics: readonly string[];
  readonly language: string;
  readonly country?: string;
  readonly reliabilityScore: SourceReliability;
  readonly freshnessScore: SourceReliability;
  readonly accessMethod: "api" | "scraping" | "manual" | "rss";
  readonly scrapeArticleLimit?: number;
  readonly createdAt: Date;
  readonly lastReviewedAt?: Date;
};

export class Source {
  private constructor(private readonly props: SourceProps) {}

  static create(props: SourceProps): Source {
    if (!sourceTypes.includes(props.type)) {
      throw new Error(`Unknown source type: ${props.type}`);
    }

    if (!sourceStatuses.includes(props.status)) {
      throw new Error(`Unknown source status: ${props.status}`);
    }

    if (props.name.trim().length === 0) {
      throw new Error("Source name cannot be empty.");
    }

    if (props.scrapeArticleLimit !== undefined && (!Number.isInteger(props.scrapeArticleLimit) || props.scrapeArticleLimit < 1)) {
      throw new RangeError("Source scrape article limit must be a positive integer.");
    }

    new URL(props.url);

    return new Source(props);
  }

  get id(): string {
    return this.props.id;
  }

  get status(): SourceStatus {
    return this.props.status;
  }

  get url(): string {
    return this.props.url;
  }

  toJSON(): SourceProps {
    return { ...this.props };
  }
}
