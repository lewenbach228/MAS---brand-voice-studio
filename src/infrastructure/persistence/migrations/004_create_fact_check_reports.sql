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
