import type { SqliteDatabase } from "./database.js";

export const migrations = [
  {
    id: "001_create_prompt_versions",
    sql: `
      CREATE TABLE IF NOT EXISTS prompt_versions (
        id TEXT PRIMARY KEY,
        agent_type TEXT NOT NULL,
        version INTEGER NOT NULL,
        content TEXT NOT NULL,
        status TEXT NOT NULL,
        created_by TEXT NOT NULL,
        created_at TEXT NOT NULL,
        activated_at TEXT,
        UNIQUE(agent_type, version)
      );

      CREATE INDEX IF NOT EXISTS idx_prompt_versions_agent_status
      ON prompt_versions(agent_type, status);
    `
  },
  {
    id: "002_create_sources",
    sql: `
      CREATE TABLE IF NOT EXISTS sources (
        id TEXT PRIMARY KEY,
        url TEXT NOT NULL,
        name TEXT NOT NULL,
        type TEXT NOT NULL,
        status TEXT NOT NULL,
        topics TEXT NOT NULL,
        language TEXT NOT NULL,
        country TEXT,
        reliability_score REAL NOT NULL,
        freshness_score REAL NOT NULL,
        access_method TEXT NOT NULL,
        created_at TEXT NOT NULL,
        last_reviewed_at TEXT
      );

      CREATE INDEX IF NOT EXISTS idx_sources_status
      ON sources(status);

      CREATE TABLE IF NOT EXISTS source_suggestions (
        id TEXT PRIMARY KEY,
        editorial_prompt_version_id TEXT NOT NULL,
        url TEXT NOT NULL,
        name TEXT NOT NULL,
        type TEXT NOT NULL,
        topics TEXT NOT NULL,
        language TEXT NOT NULL,
        country TEXT,
        score REAL NOT NULL,
        advantages TEXT NOT NULL,
        risks TEXT NOT NULL,
        recommended_action TEXT NOT NULL,
        evidence TEXT NOT NULL,
        created_at TEXT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_source_suggestions_prompt
      ON source_suggestions(editorial_prompt_version_id);
    `
  },
  {
    id: "003_create_research_packets",
    sql: `
      CREATE TABLE IF NOT EXISTS research_packets (
        id TEXT PRIMARY KEY,
        run_id TEXT NOT NULL,
        topic TEXT NOT NULL,
        facts TEXT NOT NULL,
        conflicts TEXT NOT NULL,
        unknowns TEXT NOT NULL,
        retrieved_at TEXT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_research_packets_retrieved_at
      ON research_packets(retrieved_at);
    `
  },
  {
    id: "004_create_fact_check_reports",
    sql: `
      CREATE TABLE IF NOT EXISTS fact_check_reports (
        id TEXT PRIMARY KEY,
        run_id TEXT NOT NULL,
        research_packet_id TEXT NOT NULL,
        enabled INTEGER NOT NULL,
        approved INTEGER NOT NULL,
        score REAL NOT NULL,
        verified_claims TEXT NOT NULL,
        unsupported_claims TEXT NOT NULL,
        issues TEXT NOT NULL,
        created_at TEXT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_fact_check_reports_research_packet
      ON fact_check_reports(research_packet_id);

      CREATE INDEX IF NOT EXISTS idx_fact_check_reports_created_at
      ON fact_check_reports(created_at);
    `
  },
  {
    id: "005_create_draft_documents",
    sql: `
      CREATE TABLE IF NOT EXISTS draft_documents (
        id TEXT PRIMARY KEY,
        run_id TEXT NOT NULL,
        research_packet_id TEXT NOT NULL,
        fact_check_report_id TEXT,
        prompt_version_id TEXT NOT NULL,
        status TEXT NOT NULL,
        title TEXT NOT NULL,
        format TEXT NOT NULL,
        sections TEXT NOT NULL,
        source_urls TEXT NOT NULL,
        warnings TEXT NOT NULL,
        created_at TEXT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_draft_documents_created_at
      ON draft_documents(created_at);

      CREATE INDEX IF NOT EXISTS idx_draft_documents_research_packet
      ON draft_documents(research_packet_id);
    `
  },
  {
    id: "006_create_evaluation_reports",
    sql: `
      CREATE TABLE IF NOT EXISTS evaluation_reports (
        id TEXT PRIMARY KEY,
        run_id TEXT NOT NULL,
        draft_document_id TEXT NOT NULL,
        approved INTEGER NOT NULL,
        decision TEXT NOT NULL,
        score_global REAL NOT NULL,
        criteria TEXT NOT NULL,
        blocking_issues TEXT NOT NULL,
        revision_instructions TEXT NOT NULL,
        created_at TEXT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_evaluation_reports_draft_document
      ON evaluation_reports(draft_document_id);

      CREATE INDEX IF NOT EXISTS idx_evaluation_reports_created_at
      ON evaluation_reports(created_at);
    `
  },
  {
    id: "007_create_agent_runs",
    sql: `
      CREATE TABLE IF NOT EXISTS agent_runs (
        id TEXT PRIMARY KEY,
        status TEXT NOT NULL,
        topic TEXT NOT NULL,
        fact_check_enabled INTEGER NOT NULL,
        max_revision_cycles INTEGER NOT NULL,
        prompt_version_ids TEXT NOT NULL,
        steps TEXT NOT NULL,
        created_at TEXT NOT NULL,
        completed_at TEXT
      );

      CREATE INDEX IF NOT EXISTS idx_agent_runs_created_at
      ON agent_runs(created_at);
    `
  },
  {
    id: "008_create_memory_records",
    sql: `
      CREATE TABLE IF NOT EXISTS memory_records (
        id TEXT PRIMARY KEY,
        type TEXT NOT NULL,
        run_id TEXT,
        title TEXT NOT NULL,
        summary TEXT NOT NULL,
        observations TEXT NOT NULL,
        recommendations TEXT NOT NULL,
        evidence_ids TEXT NOT NULL,
        created_at TEXT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_memory_records_run_id
      ON memory_records(run_id);

      CREATE INDEX IF NOT EXISTS idx_memory_records_type_created_at
      ON memory_records(type, created_at);
    `
  },
  {
    id: "009_create_prompt_improvement_suggestions",
    sql: `
      CREATE TABLE IF NOT EXISTS prompt_improvement_suggestions (
        id TEXT PRIMARY KEY,
        agent_type TEXT NOT NULL,
        target_prompt_version_id TEXT,
        status TEXT NOT NULL,
        title TEXT NOT NULL,
        rationale TEXT NOT NULL,
        proposed_change TEXT NOT NULL,
        expected_impact TEXT NOT NULL,
        evidence_ids TEXT NOT NULL,
        created_at TEXT NOT NULL,
        reviewed_at TEXT
      );

      CREATE INDEX IF NOT EXISTS idx_prompt_improvement_suggestions_status
      ON prompt_improvement_suggestions(status);

      CREATE INDEX IF NOT EXISTS idx_prompt_improvement_suggestions_created_at
      ON prompt_improvement_suggestions(created_at);
    `
  },
  {
    id: "010_add_source_scrape_article_limit",
    sql: `
      ALTER TABLE sources ADD COLUMN scrape_article_limit INTEGER;
    `
  },
  {
    id: "011_add_prompt_improvement_result_prompt_version_id",
    sql: `
      ALTER TABLE prompt_improvement_suggestions
      ADD COLUMN result_prompt_version_id TEXT;
    `
  },
  {
    id: "012_create_editorial_configs",
    sql: `
      CREATE TABLE IF NOT EXISTS editorial_configs (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        status TEXT NOT NULL,
        editorial_prompt TEXT NOT NULL,
        default_topics TEXT NOT NULL,
        discovery_enabled INTEGER NOT NULL,
        max_source_suggestions INTEGER NOT NULL,
        default_source_scrape_article_limit INTEGER NOT NULL,
        fact_check_enabled INTEGER NOT NULL,
        max_revision_cycles INTEGER NOT NULL,
        max_sources INTEGER NOT NULL,
        minimum_acceptance_score REAL NOT NULL,
        human_review_score_threshold REAL NOT NULL,
        prompt_improvement_enabled INTEGER NOT NULL,
        prompt_improvement_agent_types TEXT NOT NULL,
        prompt_improvement_memory_limit INTEGER NOT NULL,
        prompt_improvement_evaluation_limit INTEGER NOT NULL,
        auto_apply_prompt_improvements INTEGER NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        activated_at TEXT
      );

      CREATE INDEX IF NOT EXISTS idx_editorial_configs_status_updated_at
      ON editorial_configs(status, updated_at DESC);
    `
  }
] as const;

export function runMigrations(db: SqliteDatabase): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      id TEXT PRIMARY KEY,
      applied_at TEXT NOT NULL
    );
  `);

  const hasMigration = db.prepare("SELECT id FROM schema_migrations WHERE id = ?");
  const insertMigration = db.prepare("INSERT INTO schema_migrations (id, applied_at) VALUES (?, ?)");

  for (const migration of migrations) {
    const existing = hasMigration.get(migration.id);

    if (existing) {
      continue;
    }

    db.exec("BEGIN");

    try {
      db.exec(migration.sql);
      insertMigration.run(migration.id, new Date().toISOString());
      db.exec("COMMIT");
    } catch (error) {
      db.exec("ROLLBACK");
      throw error;
    }
  }
}
