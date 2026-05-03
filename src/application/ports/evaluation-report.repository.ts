import type { EvaluationReport } from "../../domain/entities/evaluation-report.js";

export interface EvaluationReportRepository {
  findById(id: string): Promise<EvaluationReport | null>;
  findByDraftDocumentId(draftDocumentId: string): Promise<EvaluationReport | null>;
  listRecent(limit: number): Promise<readonly EvaluationReport[]>;
  save(report: EvaluationReport): Promise<void>;
}
