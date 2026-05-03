import type { EvaluationReportRepository } from "../../src/application/ports/evaluation-report.repository.js";
import type { EvaluationReport } from "../../src/domain/entities/evaluation-report.js";

export class InMemoryEvaluationReportRepository implements EvaluationReportRepository {
  private readonly reports = new Map<string, EvaluationReport>();

  async findById(id: string): Promise<EvaluationReport | null> {
    return this.reports.get(id) ?? null;
  }

  async findByDraftDocumentId(draftDocumentId: string): Promise<EvaluationReport | null> {
    return (
      Array.from(this.reports.values())
        .filter((report) => report.toJSON().draftDocumentId === draftDocumentId)
        .sort((a, b) => b.toJSON().createdAt.getTime() - a.toJSON().createdAt.getTime())[0] ?? null
    );
  }

  async listRecent(limit: number): Promise<readonly EvaluationReport[]> {
    return Array.from(this.reports.values())
      .sort((a, b) => b.toJSON().createdAt.getTime() - a.toJSON().createdAt.getTime())
      .slice(0, limit);
  }

  async save(report: EvaluationReport): Promise<void> {
    this.reports.set(report.id, report);
  }
}
