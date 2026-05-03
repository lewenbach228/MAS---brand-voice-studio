import { AgentScore } from "../value-objects/agent-score.js";

export type EvaluationDecision = "approved" | "needs_revision" | "needs_human_review";

export type EvaluationPolicy = {
  readonly minimumAcceptanceScore: AgentScore;
  readonly humanReviewScoreThreshold: AgentScore;
};

export function decideEvaluation(score: AgentScore, policy: EvaluationPolicy): EvaluationDecision {
  if (score.isAtLeast(policy.minimumAcceptanceScore)) {
    return "approved";
  }

  if (score.isAtLeast(policy.humanReviewScoreThreshold)) {
    return "needs_human_review";
  }

  return "needs_revision";
}
