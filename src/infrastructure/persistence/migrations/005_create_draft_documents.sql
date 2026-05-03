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
