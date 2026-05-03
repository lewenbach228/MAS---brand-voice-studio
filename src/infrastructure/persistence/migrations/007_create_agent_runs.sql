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
