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
