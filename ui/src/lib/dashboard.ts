export type PromptView = {
  readonly id: string;
  readonly agentType: string;
  readonly version: number;
  readonly content: string;
  readonly status: string;
  readonly createdAt?: string;
  readonly activatedAt?: string;
};

export type SourceView = {
  readonly id: string;
  readonly url: string;
  readonly name: string;
  readonly status: string;
  readonly language: string;
  readonly topics: readonly string[];
};

export type AgentRunView = {
  readonly id: string;
  readonly status: string;
  readonly topic: string;
  readonly factCheckEnabled: boolean;
  readonly maxRevisionCycles: number;
  readonly steps: readonly {
    readonly name: string;
    readonly status: string;
    readonly durationMs: number;
    readonly outputId?: string;
    readonly message?: string;
  }[];
  readonly createdAt?: string;
  readonly completedAt?: string;
};

export type ResearchPacketView = {
  readonly id: string;
  readonly topic: string;
  readonly facts: readonly {
    readonly claim: string;
    readonly sourceUrls: readonly string[];
    readonly confidence: number;
  }[];
  readonly unknowns: readonly string[];
  readonly retrievedAt?: string;
};

export type FactCheckReportView = {
  readonly id: string;
  readonly approved: boolean;
  readonly score: number;
  readonly issues: readonly {
    readonly severity: string;
    readonly explanation: string;
  }[];
  readonly createdAt?: string;
};

export type DraftDocumentView = {
  readonly id: string;
  readonly title: string;
  readonly status: string;
  readonly format: string;
  readonly sections: readonly {
    readonly title: string;
    readonly content: string;
  }[];
  readonly warnings: readonly string[];
  readonly sourceUrls: readonly string[];
  readonly createdAt?: string;
};

export type EvaluationReportView = {
  readonly id: string;
  readonly approved: boolean;
  readonly decision: string;
  readonly scoreGlobal: number;
  readonly criteria: Record<string, number>;
  readonly revisionInstructions: readonly string[];
  readonly createdAt?: string;
};

export type EditorialConfigView = {
  readonly id: string;
  readonly name: string;
  readonly status: string;
  readonly editorialPrompt: string;
  readonly defaultTopics: readonly string[];
  readonly discoveryEnabled: boolean;
  readonly maxSourceSuggestions: number;
  readonly defaultSourceScrapeArticleLimit: number;
  readonly factCheckEnabled: boolean;
  readonly maxRevisionCycles: number;
  readonly maxSources: number;
  readonly minimumAcceptanceScore: number;
  readonly humanReviewScoreThreshold: number;
  readonly promptImprovementEnabled: boolean;
  readonly promptImprovementAgentTypes: readonly string[];
  readonly promptImprovementMemoryLimit: number;
  readonly promptImprovementEvaluationLimit: number;
  readonly autoApplyPromptImprovements: boolean;
  readonly updatedAt?: string;
};

export type PromptImprovementSuggestionView = {
  readonly id: string;
  readonly agentType: string;
  readonly targetPromptVersionId?: string;
  readonly resultPromptVersionId?: string;
  readonly status: string;
  readonly title: string;
  readonly rationale: string;
  readonly proposedChange: string;
  readonly expectedImpact: string;
  readonly evidenceIds: readonly string[];
  readonly createdAt?: string;
  readonly reviewedAt?: string;
};

export type DashboardSnapshot = {
  readonly activeEditorialConfig: EditorialConfigView | null;
  readonly prompts: readonly PromptView[];
  readonly sources: readonly SourceView[];
  readonly promptImprovements: readonly PromptImprovementSuggestionView[];
  readonly latestRun: AgentRunView | null;
  readonly latestResearchPacket: ResearchPacketView | null;
  readonly latestFactCheckReport: FactCheckReportView | null;
  readonly latestDraft: DraftDocumentView | null;
  readonly latestEvaluation: EvaluationReportView | null;
};

export type CreatePromptInput = {
  readonly agentType: "writer" | "evaluator" | "research" | "fact_checker" | "recorder" | "prompt_improvement";
  readonly content: string;
  readonly createdBy: string;
  readonly activate: boolean;
};

export type SaveEditorialConfigInput = {
  readonly name: string;
  readonly editorialPrompt: string;
  readonly defaultTopics: readonly string[];
  readonly discoveryEnabled: boolean;
  readonly maxSourceSuggestions: number;
  readonly defaultSourceScrapeArticleLimit: number;
  readonly factCheckEnabled: boolean;
  readonly maxRevisionCycles: number;
  readonly maxSources: number;
  readonly minimumAcceptanceScore: number;
  readonly humanReviewScoreThreshold: number;
  readonly promptImprovementEnabled: boolean;
  readonly promptImprovementAgentTypes: readonly string[];
  readonly promptImprovementMemoryLimit: number;
  readonly promptImprovementEvaluationLimit: number;
  readonly autoApplyPromptImprovements: boolean;
};

export type RunWorkflowInput = {
  readonly topic?: string;
  readonly articleUrl?: string;
  readonly videoUrl?: string;
  readonly articleTitle?: string;
  readonly sourceText?: string;
  readonly format: "linkedin_post" | "facebook_post" | "instagram_caption" | "x_thread" | "newsletter_intro";
  readonly factCheckEnabled: boolean;
  readonly maxSources?: number;
};

const API_BASE_URL = "http://127.0.0.1:3000";

export async function runWorkflow(input: RunWorkflowInput): Promise<void> {
  await postJson("/api/run", input, "Impossible de lancer le run editorial.");
}

export async function loadDashboardSnapshot(): Promise<DashboardSnapshot | null> {
  return getJson<DashboardSnapshot>("/api/dashboard", "Impossible de charger le dashboard.");
}

export async function saveEditorialConfig(input: SaveEditorialConfigInput): Promise<void> {
  await postJson("/api/editorial-config", input, "Impossible d'enregistrer la configuration editoriale.");
}

export async function createPromptVersion(input: CreatePromptInput): Promise<void> {
  await postJson("/api/prompts", input, "Impossible d'enregistrer le prompt.");
}

export async function resetDemoData(): Promise<void> {
  await postJson("/api/reset", {}, "Impossible de reinitialiser la base de demo.");
}

async function getJson<T>(path: string, fallbackMessage: string): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`);
  if (!response.ok) {
    const payload = (await response.json().catch(() => ({}))) as { error?: string };
    throw new Error(payload.error ?? fallbackMessage);
  }

  return (await response.json()) as T;
}

async function postJson<TBody extends Record<string, unknown>>(
  path: string,
  body: TBody,
  fallbackMessage: string
): Promise<void> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    method: "POST",
    headers: {
      "content-type": "application/json"
    },
    body: JSON.stringify(body)
  });

  if (!response.ok) {
    const payload = (await response.json().catch(() => ({}))) as { error?: string };
    throw new Error(payload.error ?? fallbackMessage);
  }
}
