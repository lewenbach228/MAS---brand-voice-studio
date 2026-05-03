import type { FactCheckReportRepository } from "../../src/application/ports/fact-check-report.repository.js";
import type { FactCheckReport } from "../../src/domain/entities/fact-check-report.js";

export class InMemoryFactCheckReportRepository implements FactCheckReportRepository {
  private readonly reports = new Map<string, FactCheckReport>();

  async findById(id: string): Promise<FactCheckReport | null> {
    return this.reports.get(id) ?? null;
  }

  async findByResearchPacketId(researchPacketId: string): Promise<FactCheckReport | null> {
    return (
      Array.from(this.reports.values())
        .filter((report) => report.toJSON().researchPacketId === researchPacketId)
        .sort((a, b) => b.toJSON().createdAt.getTime() - a.toJSON().createdAt.getTime())[0] ?? null
    );
  }

  async listRecent(limit: number): Promise<readonly FactCheckReport[]> {
    return Array.from(this.reports.values())
      .sort((a, b) => b.toJSON().createdAt.getTime() - a.toJSON().createdAt.getTime())
      .slice(0, limit);
  }

  async save(report: FactCheckReport): Promise<void> {
    this.reports.set(report.id, report);
  }
}
