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
