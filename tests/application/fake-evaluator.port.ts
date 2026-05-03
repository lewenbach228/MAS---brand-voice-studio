import type { EvaluatorOutput, EvaluatorPort, EvaluatorRequest } from "../../src/application/ports/evaluator.port.js";

export class FakeEvaluatorPort implements EvaluatorPort {
  async evaluate(request: EvaluatorRequest): Promise<EvaluatorOutput> {
    const draft = request.draft.toJSON();
    const wordCount = draft.sections.reduce((count, section) => count + countWords(section.content), 0);
    const hasSources = draft.sourceUrls.length > 0;
    const hasWarnings = draft.warnings.length > 0;
    const isBlocked = draft.status === "blocked";
    const hasUncertaintySection = draft.sections.some((section) => /incertain|unknown|risque|warning/i.test(section.title));

    const criteria = {
      factualAccuracy: clampScore(isBlocked ? 4 : hasWarnings ? 7.4 : 8.8),
      sourceCoverage: clampScore(hasSources ? 8.6 : 3),
      promptCompliance: clampScore(isBlocked ? 5 : 8.1),
      clarity: clampScore(wordCount >= 35 ? 8 : 6.8),
      toneMatch: 8,
      completeness: clampScore(hasUncertaintySection || !hasWarnings ? 8.2 : 6.4)
    };
    const blockingIssues = buildBlockingIssues(isBlocked, hasSources);
    const revisionInstructions = buildRevisionInstructions({
      isBlocked,
      hasSources,
      hasWarnings,
      hasUncertaintySection,
      wordCount
    });

    return {
      criteria,
      blockingIssues,
      revisionInstructions
    };
  }
}

function buildBlockingIssues(isBlocked: boolean, hasSources: boolean): readonly string[] {
  const issues: string[] = [];

  if (isBlocked) {
    issues.push("Le brouillon est bloque par le controle factuel.");
  }

  if (!hasSources) {
    issues.push("Le brouillon ne reference aucune source.");
  }

  return issues;
}

function buildRevisionInstructions(input: {
  readonly isBlocked: boolean;
  readonly hasSources: boolean;
  readonly hasWarnings: boolean;
  readonly hasUncertaintySection: boolean;
  readonly wordCount: number;
}): readonly string[] {
  const instructions: string[] = [];

  if (input.isBlocked) {
    instructions.push("Corriger les problemes factuels avant de relancer la redaction.");
  }

  if (!input.hasSources) {
    instructions.push("Ajouter les sources utilisees dans une section dediee.");
  }

  if (input.hasWarnings && !input.hasUncertaintySection) {
    instructions.push("Ajouter une section sur les incertitudes et limites.");
  }

  if (input.wordCount < 35) {
    instructions.push("Developper le brouillon avec plus de contexte source.");
  }

  if (instructions.length === 0) {
    instructions.push("Conserver le cadrage factuel et verifier les dates avant publication.");
  }

  return instructions;
}

function countWords(value: string): number {
  return value.trim().split(/\s+/).filter(Boolean).length;
}

function clampScore(value: number): number {
  return Math.max(0, Math.min(10, Number(value.toFixed(1))));
}
