import type { EvaluatorOutput, EvaluatorPort, EvaluatorRequest } from "../../application/ports/evaluator.port.js";
import { GeminiClient } from "./gemini-client.js";

type GeminiEvaluatorResponse = {
  readonly criteria: {
    readonly factualAccuracy: number;
    readonly sourceCoverage: number;
    readonly promptCompliance: number;
    readonly clarity: number;
    readonly toneMatch: number;
    readonly completeness: number;
  };
  readonly blockingIssues: readonly string[];
  readonly revisionInstructions: readonly string[];
};

export class GeminiEvaluatorPort implements EvaluatorPort {
  constructor(
    private readonly client: GeminiClient,
    private readonly model: string
  ) {}

  async evaluate(request: EvaluatorRequest): Promise<EvaluatorOutput> {
    const output = await this.client.generateJson<GeminiEvaluatorResponse>({
      model: this.model,
      prompt: buildPrompt(request),
      temperature: 0.1,
      schema: {
        type: "object",
        properties: {
          criteria: {
            type: "object",
            properties: {
              factualAccuracy: { type: "number" },
              sourceCoverage: { type: "number" },
              promptCompliance: { type: "number" },
              clarity: { type: "number" },
              toneMatch: { type: "number" },
              completeness: { type: "number" }
            },
            required: [
              "factualAccuracy",
              "sourceCoverage",
              "promptCompliance",
              "clarity",
              "toneMatch",
              "completeness"
            ]
          },
          blockingIssues: {
            type: "array",
            items: { type: "string" }
          },
          revisionInstructions: {
            type: "array",
            items: { type: "string" }
          }
        },
        required: ["criteria", "blockingIssues", "revisionInstructions"]
      }
    });

    return {
      criteria: {
        factualAccuracy: clampScore(output.criteria.factualAccuracy),
        sourceCoverage: clampScore(output.criteria.sourceCoverage),
        promptCompliance: clampScore(output.criteria.promptCompliance),
        clarity: clampScore(output.criteria.clarity),
        toneMatch: clampScore(output.criteria.toneMatch),
        completeness: clampScore(output.criteria.completeness)
      },
      blockingIssues: output.blockingIssues.map((issue) => issue.trim()).filter(Boolean),
      revisionInstructions: output.revisionInstructions.map((instruction) => instruction.trim()).filter(Boolean)
    };
  }
}

function buildPrompt(request: EvaluatorRequest): string {
  const formatInstructions = buildFormatInstructions(request.draft.toJSON().format);
  const researchPacket = request.researchPacket?.toJSON() ?? null;
  const factCheckReport = request.factCheckReport?.toJSON() ?? null;

  return [
    "You are the Evaluation Agent for an editorial rewriting workflow.",
    "Evaluate the draft in French using a 0 to 10 scale for each criterion.",
    "Be conservative about factual accuracy and source coverage.",
    "If the draft contains unsupported claims, mention them as blocking issues.",
    "Penalize outputs that look like mini-articles when the requested format is a social post.",
    "Check whether the copy is truly native to the target platform and ready to paste.",
    "Return strict JSON only.",
    "",
    "Format-specific expectations:",
    formatInstructions,
    "",
    "Evaluator prompt version:",
    request.prompt.content,
    "",
    "Research packet:",
    JSON.stringify(researchPacket, null, 2),
    "",
    "Source validation report:",
    JSON.stringify(factCheckReport, null, 2),
    "",
    "Draft document:",
    JSON.stringify(request.draft.toJSON(), null, 2)
  ].join("\n");
}

function clampScore(value: number): number {
  return Number(Math.max(0, Math.min(10, value)).toFixed(1));
}

function buildFormatInstructions(format: string): string {
  switch (format) {
    case "linkedin_post":
      return [
        "- The output should have a sharp hook, short paragraphs, and a professional but native LinkedIn rhythm.",
        "- It should not look like an article with subheads.",
        "- It should contain visible breathing room between paragraphs.",
        "- Emojis, if present, should be tasteful and limited.",
        "- It should usually end with a soft CTA and 3 to 5 hashtags."
      ].join("\n");
    case "facebook_post":
      return [
        "- The output should feel conversational and human.",
        "- It should not read like a polished article.",
        "- Paragraphs should be visually separated.",
        "- A closing engagement question is a plus."
      ].join("\n");
    case "instagram_caption":
      return [
        "- The output should feel visual, punchy, and compact.",
        "- It should use line breaks and emojis naturally.",
        "- It should end with a CTA and a useful hashtag block."
      ].join("\n");
    case "x_thread":
      return [
        "- The output should be extremely concise and scannable.",
        "- It should read like thread copy, not prose.",
        "- Line breaks should make the thread easy to scan.",
        "- Hashtags should be minimal or absent."
      ].join("\n");
    case "newsletter_intro":
      return [
        "- The output should read like an editorial email opening.",
        "- It should be compact, polished, and free of hashtags."
      ].join("\n");
    default:
      return "- The output should match the requested format naturally.";
  }
}
