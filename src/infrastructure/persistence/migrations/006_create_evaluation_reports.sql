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
