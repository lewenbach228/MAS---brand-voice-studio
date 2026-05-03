import { FactCheckReport, type FactCheckIssue } from "../../domain/entities/fact-check-report.js";
import { createId } from "../../shared/ids/create-id.js";
import type { Clock } from "../../shared/time/clock.js";
import type { FactCheckReportRepository } from "../ports/fact-check-report.repository.js";
import type { ResearchPacketRepository } from "../ports/research-packet.repository.js";

export type RunFactCheckInput = {
  readonly researchPacketId: string;
  readonly enabled: boolean;
  readonly minimumConfidence?: number;
};

export class ResearchPacketNotFoundError extends Error {
  constructor(id: string) {
    super(`Research packet not found: ${id}`);
  }
}

export class RunFactCheckUseCase {
  constructor(
    private readonly researchPackets: ResearchPacketRepository,
    private readonly factCheckReports: FactCheckReportRepository,
    private readonly clock: Clock
  ) {}

  async execute(input: RunFactCheckInput): Promise<FactCheckReport> {
    const packet = await this.researchPackets.findById(input.researchPacketId);

    if (!packet) {
      throw new ResearchPacketNotFoundError(input.researchPacketId);
    }

    const packetData = packet.toJSON();

    if (!input.enabled) {
      const disabledReport = FactCheckReport.create({
        id: createId("fact"),
        runId: packetData.runId,
        researchPacketId: packetData.id,
        enabled: false,
        approved: true,
        score: 0,
        verifiedClaims: [],
        unsupportedClaims: [],
        issues: [],
        createdAt: this.clock.now()
      });

      await this.factCheckReports.save(disabledReport);
      return disabledReport;
    }

    const minimumConfidence = input.minimumConfidence ?? 0.55;
    const issues = buildIssues(packetData.facts, packetData.unknowns, minimumConfidence);
    const blockingIssues = issues.filter((issue) => issue.severity === "blocking");
    const unsupportedClaims = issues
      .filter((issue) => issue.severity === "blocking" || issue.severity === "high")
      .map((issue) => issue.claim);
    const verifiedClaims = packetData.facts
      .filter((fact) => fact.confidence >= minimumConfidence && fact.sourceUrls.length > 0)
      .map((fact) => fact.claim);
    const score = scoreFactCheck(packetData.facts.length, issues);

    const report = FactCheckReport.create({
      id: createId("fact"),
      runId: packetData.runId,
      researchPacketId: packetData.id,
      enabled: true,
      approved: blockingIssues.length === 0 && score >= 6.5,
      score,
      verifiedClaims,
      unsupportedClaims,
      issues,
      createdAt: this.clock.now()
    });

    await this.factCheckReports.save(report);
    return report;
  }
}

type FactForCheck = {
  readonly claim: string;
  readonly sourceUrls: readonly string[];
  readonly confidence: number;
};

function buildIssues(
  facts: readonly FactForCheck[],
  unknowns: readonly string[],
  minimumConfidence: number
): readonly FactCheckIssue[] {
  const issues: FactCheckIssue[] = [];

  for (const fact of facts) {
    if (fact.sourceUrls.length === 0) {
      issues.push({
        severity: "blocking",
        claim: fact.claim,
        explanation: "Claim has no source URL.",
        sourceUrls: []
      });
      continue;
    }

    if (fact.confidence < minimumConfidence) {
      issues.push({
        severity: fact.confidence < 0.45 ? "high" : "medium",
        claim: fact.claim,
        explanation: `Claim confidence ${fact.confidence} is below required ${minimumConfidence}.`,
        sourceUrls: fact.sourceUrls
      });
    }

    if (/rumor|rumeur|unconfirmed|not confirmed|pas confirme/i.test(fact.claim)) {
      issues.push({
        severity: "medium",
        claim: fact.claim,
        explanation: "Claim explicitly contains uncertainty language and must be framed carefully.",
        sourceUrls: fact.sourceUrls
      });
    }
  }

  for (const unknown of unknowns) {
    issues.push({
      severity: "low",
      claim: unknown,
      explanation: "Research packet contains an unresolved unknown.",
      sourceUrls: []
    });
  }

  return issues;
}

function scoreFactCheck(totalFacts: number, issues: readonly FactCheckIssue[]): number {
  if (totalFacts === 0) {
    return 4.5;
  }

  const penalty = issues.reduce((sum, issue) => {
    if (issue.severity === "blocking") {
      return sum + 4;
    }

    if (issue.severity === "high") {
      return sum + 2.5;
    }

    if (issue.severity === "medium") {
      return sum + 1.2;
    }

    return sum + 0.2;
  }, 0);

  return Number(Math.max(0, 10 - penalty).toFixed(1));
}
