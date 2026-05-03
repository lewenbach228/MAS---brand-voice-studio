export type EvaluationCriteria = {
  readonly factualAccuracy: number;
  readonly sourceCoverage: number;
  readonly promptCompliance: number;
  readonly clarity: number;
  readonly toneMatch: number;
  readonly completeness: number;
};

export type EvaluationReportProps = {
  readonly id: string;
  readonly runId: string;
  readonly draftDocumentId: string;
  readonly approved: boolean;
  readonly decision: "approved" | "needs_revision" | "needs_human_review";
  readonly scoreGlobal: number;
  readonly criteria: EvaluationCriteria;
  readonly blockingIssues: readonly string[];
  readonly revisionInstructions: readonly string[];
  readonly createdAt: Date;
};

export class EvaluationReport {
  private constructor(private readonly props: EvaluationReportProps) {}

  static create(props: EvaluationReportProps): EvaluationReport {
    assertScore(props.scoreGlobal, "scoreGlobal");

    for (const [key, value] of Object.entries(props.criteria)) {
      assertScore(value, key);
    }

    if (props.approved && props.blockingIssues.length > 0) {
      throw new Error("Approved evaluation reports cannot contain blocking issues.");
    }

    return new EvaluationReport(props);
  }

  get id(): string {
    return this.props.id;
  }

  toJSON(): EvaluationReportProps {
    return { ...this.props };
  }
}

function assertScore(value: number, field: string): void {
  if (!Number.isFinite(value) || value < 0 || value > 10) {
    throw new RangeError(`${field} must be a number between 0 and 10.`);
  }
}
