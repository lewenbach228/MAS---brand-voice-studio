import type { SourceRepository } from "../../../application/ports/source.repository.js";
import { Source, type SourceStatus, type SourceType } from "../../../domain/entities/source.js";
import { SourceReliability } from "../../../domain/value-objects/source-reliability.js";
import type { SqliteDatabase } from "../database.js";

type SourceRow = {
  id: string;
  url: string;
  name: string;
  type: string;
  status: string;
  topics: string;
  language: string;
  country: string | null;
  reliability_score: number;
  freshness_score: number;
  access_method: "api" | "scraping" | "manual" | "rss";
  scrape_article_limit: number | null;
  created_at: string;
  last_reviewed_at: string | null;
};

export class SqliteSourceRepository implements SourceRepository {
  constructor(private readonly db: SqliteDatabase) {}

  async findSourceById(id: string): Promise<Source | null> {
    const row = this.db.prepare("SELECT * FROM sources WHERE id = ?").get(id) as SourceRow | undefined;
    return row ? sourceToDomain(row) : null;
  }

  async listSources(status?: SourceStatus): Promise<readonly Source[]> {
    const rows = status
      ? (this.db.prepare("SELECT * FROM sources WHERE status = ? ORDER BY created_at DESC").all(status) as SourceRow[])
      : (this.db.prepare("SELECT * FROM sources ORDER BY created_at DESC").all() as SourceRow[]);

    return rows.map(sourceToDomain);
  }

  async saveSource(source: Source): Promise<void> {
    const data = source.toJSON();

    this.db
      .prepare(
        `
          INSERT INTO sources (
            id,
            url,
            name,
            type,
            status,
            topics,
            language,
            country,
            reliability_score,
            freshness_score,
            access_method,
            scrape_article_limit,
            created_at,
            last_reviewed_at
          )
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          ON CONFLICT(id) DO UPDATE SET
            status = excluded.status,
            reliability_score = excluded.reliability_score,
            freshness_score = excluded.freshness_score,
            scrape_article_limit = excluded.scrape_article_limit,
            last_reviewed_at = excluded.last_reviewed_at
        `
      )
      .run(
        data.id,
        data.url,
        data.name,
        data.type,
        data.status,
        JSON.stringify(data.topics),
        data.language,
        data.country ?? null,
        data.reliabilityScore.value,
        data.freshnessScore.value,
        data.accessMethod,
        data.scrapeArticleLimit ?? null,
        data.createdAt.toISOString(),
        data.lastReviewedAt?.toISOString() ?? null
      );
  }
}

function sourceToDomain(row: SourceRow): Source {
  return Source.create({
    id: row.id,
    url: row.url,
    name: row.name,
    type: row.type as SourceType,
    status: row.status as SourceStatus,
    topics: parseJson<string[]>(row.topics),
    language: row.language,
    country: row.country ?? undefined,
    reliabilityScore: SourceReliability.create(row.reliability_score),
    freshnessScore: SourceReliability.create(row.freshness_score),
    accessMethod: row.access_method,
    scrapeArticleLimit: row.scrape_article_limit ?? undefined,
    createdAt: new Date(row.created_at),
    lastReviewedAt: row.last_reviewed_at ? new Date(row.last_reviewed_at) : undefined
  });
}

function parseJson<T>(value: string): T {
  return JSON.parse(value) as T;
}
