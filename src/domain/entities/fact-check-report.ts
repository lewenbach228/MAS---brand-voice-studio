export type FactCheckIssueSeverity = "low" | "medium" | "high" | "blocking";

export type FactCheckIssue = {
  readonly severity: FactCheckIssueSeverity;
  readonly claim: string;
  readonly explanation: string;
  readonly sourceUrls: readonly string[];
};

export type FactCheckReportProps = {
  readonly id: string;
  readonly runId: string;
  readonly researchPacketId: string;
  readonly enabled: boolean;
  readonly approved: boolean;
  readonly score: number;
  readonly verifiedClaims: readonly string[];
  readonly unsupportedClaims: readonly string[];
  readonly issues: readonly FactCheckIssue[];
  readonly createdAt: Date;
};

export class FactCheckReport {
  private constructor(private readonly props: FactCheckReportProps) {}

  static create(props: FactCheckReportProps): FactCheckReport {
    if (!Number.isFinite(props.score) || props.score < 0 || props.score > 10) {
      throw new RangeError("Fact-check score must be between 0 and 10.");
    }

    if (!props.enabled && props.issues.length > 0) {
      throw new Error("Disabled fact-check reports cannot include issues.");
    }

    if (!props.enabled && props.score !== 0) {
      throw new Error("Disabled fact-check reports must have score 0.");
    }

    return new FactCheckReport(props);
  }

  get id(): string {
    return this.props.id;
  }

  toJSON(): FactCheckReportProps {
    return { ...this.props };
  }
}
