import { PromptImprovementSuggestion } from "../../domain/entities/prompt-improvement-suggestion.js";
import type { AgentType } from "../../domain/entities/prompt-version.js";
import { createId } from "../../shared/ids/create-id.js";
import type { Clock } from "../../shared/time/clock.js";
import type { EvaluationReportRepository } from "../ports/evaluation-report.repository.js";
import type { MemoryRecordRepository } from "../ports/memory-record.repository.js";
import type { PromptImprovementSuggestionRepository } from "../ports/prompt-improvement-suggestion.repository.js";
import type { PromptRepository } from "../ports/prompt.repository.js";

export type SuggestPromptImprovementsInput = {
  readonly agentType?: AgentType;
  readonly memoryLimit?: number;
  readonly evaluationLimit?: number;
};

export class SuggestPromptImprovementsUseCase {
  constructor(
    private readonly prompts: PromptRepository,
    private readonly memories: MemoryRecordRepository,
    private readonly evaluations: EvaluationReportRepository,
    private readonly suggestions: PromptImprovementSuggestionRepository,
    private readonly clock: Clock
  ) {}

  async execute(input: SuggestPromptImprovementsInput = {}): Promise<readonly PromptImprovementSuggestion[]> {
    const agentType = input.agentType ?? "writer";
    const activePrompt = await this.prompts.findActiveByAgentType(agentType);
    const strategicMemories = await this.memories.listByType("strategic", input.memoryLimit ?? 10);
    const recentEvaluations = await this.evaluations.listRecent(input.evaluationLimit ?? 10);
    const candidates = buildCandidates({
      agentType,
      targetPromptVersionId: activePrompt?.id,
      memoryEvidence: strategicMemories.map((memory) => memory.toJSON()),
      evaluationEvidence: recentEvaluations.map((evaluation) => evaluation.toJSON()),
      now: this.clock.now()
    });

    for (const candidate of candidates) {
      await this.suggestions.save(candidate);
    }

    return candidates;
  }
}

type CandidateInput = {
  readonly agentType: AgentType;
  readonly targetPromptVersionId?: string;
  readonly memoryEvidence: readonly {
    readonly id: string;
    readonly summary: string;
    readonly observations: readonly string[];
    readonly recommendations: readonly string[];
  }[];
  readonly evaluationEvidence: readonly {
    readonly id: string;
    readonly scoreGlobal: number;
    readonly criteria: {
      readonly factualAccuracy: number;
      readonly sourceCoverage: number;
      readonly promptCompliance: number;
      readonly clarity: number;
      readonly toneMatch: number;
      readonly completeness: number;
    };
    readonly revisionInstructions: readonly string[];
  }[];
  readonly now: Date;
};

function buildCandidates(input: CandidateInput): readonly PromptImprovementSuggestion[] {
  const candidates: PromptImprovementSuggestion[] = [];
  const evidenceIds = [
    ...input.memoryEvidence.map((memory) => memory.id),
    ...input.evaluationEvidence.map((evaluation) => evaluation.id)
  ];

  if (evidenceIds.length === 0) {
    return [];
  }

  const avgSourceCoverage = average(input.evaluationEvidence.map((evaluation) => evaluation.criteria.sourceCoverage));
  const avgFactualAccuracy = average(input.evaluationEvidence.map((evaluation) => evaluation.criteria.factualAccuracy));
  const avgCompleteness = average(input.evaluationEvidence.map((evaluation) => evaluation.criteria.completeness));
  const avgPromptCompliance = average(input.evaluationEvidence.map((evaluation) => evaluation.criteria.promptCompliance));
  const avgToneMatch = average(input.evaluationEvidence.map((evaluation) => evaluation.criteria.toneMatch));
  const avgClarity = average(input.evaluationEvidence.map((evaluation) => evaluation.criteria.clarity));
  const allRecommendations = [
    ...input.memoryEvidence.flatMap((memory) => memory.recommendations),
    ...input.evaluationEvidence.flatMap((evaluation) => evaluation.revisionInstructions)
  ].join(" ");

  if (input.agentType === "writer" && avgSourceCoverage < 8.5) {
    candidates.push(
      createSuggestion(input, {
        title: "Renforcer la citation explicite des sources",
        rationale: `La couverture source moyenne est ${avgSourceCoverage.toFixed(1)}/10 sur les evaluations recentes.`,
        proposedChange:
          "Ajouter au prompt writer: 'Chaque affirmation importante doit etre rattachee a une source explicite, et les sources doivent apparaitre dans une section dediee.'",
        expectedImpact: "Augmenter le score de couverture source et reduire les revisions sur les claims mal attribues."
      })
    );
  }

  if (input.agentType === "writer" && avgCompleteness < 8) {
    candidates.push(
      createSuggestion(input, {
        title: "Forcer une section incertitudes",
        rationale: `La completude moyenne est ${avgCompleteness.toFixed(1)}/10 et les recommandations recentes mentionnent: ${allRecommendations}`,
        proposedChange:
          "Ajouter au prompt writer: 'Inclure systematiquement une section sur les incertitudes, conflits et limites des donnees disponibles.'",
        expectedImpact: "Reduire les cycles de revision lies aux inconnues non explicitees."
      })
    );
  }

  if (input.agentType === "writer" && avgPromptCompliance < 7.5) {
    candidates.push(
      createSuggestion(input, {
        title: "Rendre la copy plus native au format",
        rationale: `La conformité au format demandé est de ${avgPromptCompliance.toFixed(1)}/10 sur les évaluations récentes.`,
        proposedChange:
          "Ajouter au prompt writer: 'Refuser les structures de mini-article. Produire une copy immédiatement publiable, avec hook, rythme natif à la plateforme, respiration visuelle et CTA crédible.'",
        expectedImpact: "Réduire les sorties trop génériques ou insuffisamment adaptées au réseau ciblé."
      })
    );
  }

  if (input.agentType === "writer" && avgToneMatch < 7.5) {
    candidates.push(
      createSuggestion(input, {
        title: "Durcir la voix éditoriale",
        rationale: `Le tone match moyen est de ${avgToneMatch.toFixed(1)}/10 sur les évaluations récentes.`,
        proposedChange:
          "Ajouter au prompt writer: 'Éviter les hooks fades, les phrases marketing interchangeables et les CTA creux. La sortie doit sembler écrite par un content strategist premium.'",
        expectedImpact: "Obtenir des posts plus distinctifs, plus mémorables et moins 'générateur marketing'."
      })
    );
  }

  if (input.agentType === "evaluator" && avgFactualAccuracy < 8) {
    candidates.push(
      createSuggestion(input, {
        title: "Rendre l'evaluation factuelle plus stricte",
        rationale: `La factualite moyenne est ${avgFactualAccuracy.toFixed(1)}/10 sur les rapports recents.`,
        proposedChange:
          "Ajouter au prompt evaluator: 'Penaliser fortement toute affirmation sans source directe ou avec un niveau de confiance inferieur au seuil configure.'",
        expectedImpact: "Mieux separer les drafts publiables des drafts necessitant une revue humaine."
      })
    );
  }

  if (input.agentType === "evaluator" && avgPromptCompliance < 7.5) {
    candidates.push(
      createSuggestion(input, {
        title: "Durcir l'évaluation des formats sociaux",
        rationale: `La conformité moyenne au format est de ${avgPromptCompliance.toFixed(1)}/10 sur les évaluations récentes.`,
        proposedChange:
          "Ajouter au prompt evaluator: 'Pénaliser explicitement les hooks clichés, les CTA faibles, les hashtags paresseux et toute sortie qui ressemble encore à un post marketing générique.'",
        expectedImpact: "Mieux filtrer les sorties correctes mais pas encore assez fortes pour une vraie publication."
      })
    );
  }

  if (input.agentType === "research" && avgSourceCoverage < 8.5) {
    candidates.push(
      createSuggestion(input, {
        title: "Extraire des claims plus réutilisables",
        rationale: `La couverture source moyenne est de ${avgSourceCoverage.toFixed(1)}/10 sur les évaluations récentes.`,
        proposedChange:
          "Ajouter au prompt Source Analysis: 'Extraire en priorité les bénéfices explicites, les tensions concrètes, les signaux de preuve et les formulations différenciantes directement réutilisables par le writer.'",
        expectedImpact: "Donner au writer une matière plus solide et moins générique dès le départ."
      })
    );
  }

  if (input.agentType === "fact_checker" && avgFactualAccuracy < 8.5) {
    candidates.push(
      createSuggestion(input, {
        title: "Mieux signaler les promesses amplifiées",
        rationale: `La factualité moyenne est de ${avgFactualAccuracy.toFixed(1)}/10 sur les évaluations récentes.`,
        proposedChange:
          "Ajouter au prompt Source Validation: 'Signaler toute formulation qui pourrait pousser le writer à extrapoler la promesse produit au-delà de la source.'",
        expectedImpact: "Réduire les drafts séduisants mais trop ambitieux ou insuffisamment ancrés dans la matière source."
      })
    );
  }

  if (input.agentType === "fact_checker" && avgClarity < 8) {
    candidates.push(
      createSuggestion(input, {
        title: "Clarifier les zones de doute avant écriture",
        rationale: `La clarté moyenne est de ${avgClarity.toFixed(1)}/10 sur les évaluations récentes.`,
        proposedChange:
          "Ajouter au prompt Source Validation: 'Rendre explicites les zones floues et les claims trop vagues avant de passer la main au writer.'",
        expectedImpact: "Limiter les réécritures floues et améliorer la netteté du message final."
      })
    );
  }

  if (candidates.length === 0) {
    candidates.push(
      createBaselineSuggestion(input)
    );
  }

  return candidates;
}

function createSuggestion(
  input: CandidateInput,
  data: {
    readonly title: string;
    readonly rationale: string;
    readonly proposedChange: string;
    readonly expectedImpact: string;
  }
): PromptImprovementSuggestion {
  return PromptImprovementSuggestion.create({
    id: createId("suggestion"),
    agentType: input.agentType,
    targetPromptVersionId: input.targetPromptVersionId,
    status: "pending",
    title: data.title,
    rationale: data.rationale,
    proposedChange: data.proposedChange,
    expectedImpact: data.expectedImpact,
    evidenceIds: [
      ...input.memoryEvidence.map((memory) => memory.id),
      ...input.evaluationEvidence.map((evaluation) => evaluation.id)
    ],
    createdAt: input.now
  });
}

function average(values: readonly number[]): number {
  if (values.length === 0) {
    return 10;
  }

  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function createBaselineSuggestion(input: CandidateInput): PromptImprovementSuggestion {
  const byAgent: Record<AgentType, { title: string; rationale: string; proposedChange: string; expectedImpact: string }> = {
    writer: {
      title: "Conserver le writer comme baseline",
      rationale: "Les runs récents ne montrent pas encore de faiblesse récurrente suffisamment nette sur la rédaction.",
      proposedChange:
        "Ne pas modifier le prompt writer pour le moment. Continuer à accumuler des sorties avant de durcir davantage le style ou la structure.",
      expectedImpact: "Éviter de sur-optimiser le writer sans signal qualité vraiment stable."
    },
    evaluator: {
      title: "Conserver l'evaluator comme baseline",
      rationale: "Les évaluations récentes ne montrent pas encore de biais suffisamment stable pour imposer un nouveau durcissement.",
      proposedChange:
        "Ne pas modifier le prompt evaluator pour l'instant. Continuer à observer si les mêmes défauts reviennent plusieurs runs de suite.",
      expectedImpact: "Stabiliser le niveau d'exigence avant d'ajouter de nouvelles règles de review."
    },
    source_discovery: {
      title: "Conserver Source Discovery comme baseline",
      rationale: "Aucune faiblesse récurrente prioritaire n'est remontée sur ce rôle hérité.",
      proposedChange:
        "Ne pas modifier ce prompt pour le moment. Ce rôle n'est plus central dans la démo actuelle.",
      expectedImpact: "Éviter de complexifier un rôle secondaire qui n'est pas exposé dans le produit."
    },
    research: {
      title: "Conserver Source Analysis comme baseline",
      rationale: "L'analyse source récente ne montre pas encore de faiblesse récurrente prioritaire.",
      proposedChange:
        "Conserver le prompt Source Analysis pour le moment et continuer à observer la qualité de la matière extraite sur plusieurs formats.",
      expectedImpact: "Éviter un changement prématuré tant que la matière source reste globalement exploitable."
    },
    fact_checker: {
      title: "Conserver Source Validation comme baseline",
      rationale: "La validation source récente ne montre pas encore de faiblesse récurrente prioritaire.",
      proposedChange:
        "Conserver le prompt Source Validation pour le moment et continuer à mesurer sa capacité à bloquer les promesses trop ambitieuses.",
      expectedImpact: "Éviter un changement prématuré sans signal qualité suffisant."
    },
    recorder: {
      title: "Conserver le recorder comme baseline",
      rationale: "Les signaux récents ne montrent pas de faiblesse récurrente prioritaire.",
      proposedChange: "Continuer à collecter des runs avant de modifier le comportement du recorder.",
      expectedImpact: "Préserver une base de comparaison stable."
    },
    prompt_improvement: {
      title: "Conserver la boucle d'amélioration comme baseline",
      rationale: "Les signaux récents ne montrent pas de faiblesse récurrente prioritaire.",
      proposedChange: "Continuer à collecter des runs avant de modifier les heuristiques de prompt improvement.",
      expectedImpact: "Préserver une base d'apprentissage stable."
    }
  };

  return createSuggestion(input, byAgent[input.agentType]);
}
