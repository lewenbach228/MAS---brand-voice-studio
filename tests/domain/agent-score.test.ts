import { describe, expect, it } from "vitest";
import { AgentScore } from "../../src/domain/value-objects/agent-score.js";
import { decideEvaluation } from "../../src/domain/services/evaluation-policy.service.js";

describe("AgentScore", () => {
  it("accepts scores between 0 and 10", () => {
    expect(AgentScore.create(8).value).toBe(8);
  });

  it("rejects scores outside the accepted range", () => {
    expect(() => AgentScore.create(10.1)).toThrow(RangeError);
  });
});

describe("decideEvaluation", () => {
  const policy = {
    minimumAcceptanceScore: AgentScore.create(8),
    humanReviewScoreThreshold: AgentScore.create(6.5)
  };

  it("approves scores above the acceptance threshold", () => {
    expect(decideEvaluation(AgentScore.create(8.1), policy)).toBe("approved");
  });

  it("requests revision for mid-range scores", () => {
    expect(decideEvaluation(AgentScore.create(7), policy)).toBe("needs_human_review");
  });

  it("requires human review for low scores", () => {
    expect(decideEvaluation(AgentScore.create(5.9), policy)).toBe("needs_revision");
  });
});
