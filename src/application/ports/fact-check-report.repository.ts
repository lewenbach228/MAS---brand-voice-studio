import type { FactCheckReport } from "../../domain/entities/fact-check-report.js";

export interface FactCheckReportRepository {
  findById(id: string): Promise<FactCheckReport | null>;
  findByResearchPacketId(researchPacketId: string): Promise<FactCheckReport | null>;
  listRecent(limit: number): Promise<readonly FactCheckReport[]>;
  save(report: FactCheckReport): Promise<void>;
}
