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
