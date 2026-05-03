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
