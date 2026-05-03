import type { EditorialConfigRepository } from "../../../application/ports/editorial-config.repository.js";
import { EditorialConfig } from "../../../domain/entities/editorial-config.js";
import type { AgentType } from "../../../domain/entities/prompt-version.js";
import type { SqliteDatabase } from "../database.js";

type EditorialConfigRow = {
  id: string;
  name: string;
  status: "active" | "archived";
  editorial_prompt: string;
  default_topics: string;
  discovery_enabled: number;
  max_source_suggestions: number;
  default_source_scrape_article_limit: number;
  fact_check_enabled: number;
  max_revision_cycles: number;
  max_sources: number;
  minimum_acceptance_score: number;
  human_review_score_threshold: number;
  prompt_improvement_enabled: number;
  prompt_improvement_agent_types: string;
  prompt_improvement_memory_limit: number;
  prompt_improvement_evaluation_limit: number;
  auto_apply_prompt_improvements: number;
  created_at: string;
  updated_at: string;
  activated_at: string | null;
};

export class SqliteEditorialConfigRepository implements EditorialConfigRepository {
  constructor(private readonly db: SqliteDatabase) {}

  async findActive(): Promise<EditorialConfig | null> {
    const row = this.db
      .prepare("SELECT * FROM editorial_configs WHERE status = 'active' ORDER BY updated_at DESC LIMIT 1")
      .get() as EditorialConfigRow | undefined;

    return row ? toDomain(row) : null;
  }

  async listRecent(limit: number): Promise<readonly EditorialConfig[]> {
    const rows = this.db
      .prepare("SELECT * FROM editorial_configs ORDER BY updated_at DESC LIMIT ?")
      .all(limit) as EditorialConfigRow[];

    return rows.map(toDomain);
  }

  async save(config: EditorialConfig): Promise<void> {
    const data = config.toJSON();

    this.db
      .prepare(
        `
          INSERT INTO editorial_configs (
            id,
            name,
            status,
            editorial_prompt,
            default_topics,
            discovery_enabled,
            max_source_suggestions,
            default_source_scrape_article_limit,
            fact_check_enabled,
            max_revision_cycles,
            max_sources,
            minimum_acceptance_score,
            human_review_score_threshold,
            prompt_improvement_enabled,
            prompt_improvement_agent_types,
            prompt_improvement_memory_limit,
            prompt_improvement_evaluation_limit,
            auto_apply_prompt_improvements,
            created_at,
            updated_at,
            activated_at
          )
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          ON CONFLICT(id) DO UPDATE SET
            name = excluded.name,
            status = excluded.status,
            editorial_prompt = excluded.editorial_prompt,
            default_topics = excluded.default_topics,
            discovery_enabled = excluded.discovery_enabled,
            max_source_suggestions = excluded.max_source_suggestions,
            default_source_scrape_article_limit = excluded.default_source_scrape_article_limit,
            fact_check_enabled = excluded.fact_check_enabled,
            max_revision_cycles = excluded.max_revision_cycles,
            max_sources = excluded.max_sources,
            minimum_acceptance_score = excluded.minimum_acceptance_score,
            human_review_score_threshold = excluded.human_review_score_threshold,
            prompt_improvement_enabled = excluded.prompt_improvement_enabled,
            prompt_improvement_agent_types = excluded.prompt_improvement_agent_types,
            prompt_improvement_memory_limit = excluded.prompt_improvement_memory_limit,
            prompt_improvement_evaluation_limit = excluded.prompt_improvement_evaluation_limit,
            auto_apply_prompt_improvements = excluded.auto_apply_prompt_improvements,
            updated_at = excluded.updated_at,
            activated_at = excluded.activated_at
        `
      )
      .run(
        data.id,
        data.name,
        data.status,
        data.editorialPrompt,
        JSON.stringify(data.defaultTopics),
        data.discoveryEnabled ? 1 : 0,
        data.maxSourceSuggestions,
        data.defaultSourceScrapeArticleLimit,
        data.factCheckEnabled ? 1 : 0,
        data.maxRevisionCycles,
        data.maxSources,
        data.minimumAcceptanceScore,
        data.humanReviewScoreThreshold,
        data.promptImprovementEnabled ? 1 : 0,
        JSON.stringify(data.promptImprovementAgentTypes),
        data.promptImprovementMemoryLimit,
        data.promptImprovementEvaluationLimit,
        data.autoApplyPromptImprovements ? 1 : 0,
        data.createdAt.toISOString(),
        data.updatedAt.toISOString(),
        data.activatedAt?.toISOString() ?? null
      );
  }

  async archiveActive(updatedAt: Date): Promise<void> {
    this.db
      .prepare("UPDATE editorial_configs SET status = 'archived', updated_at = ? WHERE status = 'active'")
      .run(updatedAt.toISOString());
  }
}

function toDomain(row: EditorialConfigRow): EditorialConfig {
  return EditorialConfig.create({
    id: row.id,
    name: row.name,
    status: row.status,
    editorialPrompt: row.editorial_prompt,
    defaultTopics: readStringArray(row.default_topics),
    discoveryEnabled: row.discovery_enabled === 1,
    maxSourceSuggestions: row.max_source_suggestions,
    defaultSourceScrapeArticleLimit: row.default_source_scrape_article_limit,
    factCheckEnabled: row.fact_check_enabled === 1,
    maxRevisionCycles: row.max_revision_cycles,
    maxSources: row.max_sources,
    minimumAcceptanceScore: row.minimum_acceptance_score,
    humanReviewScoreThreshold: row.human_review_score_threshold,
    promptImprovementEnabled: row.prompt_improvement_enabled === 1,
    promptImprovementAgentTypes: readStringArray(row.prompt_improvement_agent_types) as AgentType[],
    promptImprovementMemoryLimit: row.prompt_improvement_memory_limit,
    promptImprovementEvaluationLimit: row.prompt_improvement_evaluation_limit,
    autoApplyPromptImprovements: row.auto_apply_prompt_improvements === 1,
    createdAt: new Date(row.created_at),
    updatedAt: new Date(row.updated_at),
    activatedAt: row.activated_at ? new Date(row.activated_at) : undefined
  });
}

function readStringArray(value: string): string[] {
  try {
    const parsed = JSON.parse(value) as unknown;
    return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === "string" && item.length > 0) : [];
  } catch {
    return [];
  }
}
