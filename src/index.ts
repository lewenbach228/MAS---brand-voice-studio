import { randomUUID } from "node:crypto";
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { ActivatePromptVersionUseCase } from "./application/use-cases/activate-prompt-version.use-case.js";
import { CreatePromptVersionUseCase } from "./application/use-cases/create-prompt-version.use-case.js";
import { RecordAgentRunUseCase } from "./application/use-cases/record-agent-run.use-case.js";
import { RunEditorialWorkflowUseCase } from "./application/use-cases/run-editorial-workflow.use-case.js";
import { SuggestPromptImprovementsUseCase } from "./application/use-cases/suggest-prompt-improvements.use-case.js";
import { EditorialConfig } from "./domain/entities/editorial-config.js";
import { contentFormats, type ContentFormat } from "./domain/entities/draft-document.js";
import { env } from "./infrastructure/config/env.js";
import { createLogger } from "./infrastructure/logging/logger.js";
import { createRuntime } from "./interfaces/cli/runtime.js";
import { systemClock } from "./shared/time/clock.js";

const logger = createLogger(env);
const runtime = await createRuntime();
const { db } = runtime;
const port = resolvePort(env.APP_URL);

const server = createServer(async (request, response) => {
  setCorsHeaders(response);
  const url = new URL(request.url ?? "/", `http://127.0.0.1:${port}`);

  if (request.method === "OPTIONS") {
    response.writeHead(204);
    response.end();
    return;
  }

  if (request.method === "GET" && url.pathname === "/health") {
    sendJson(response, 200, { ok: true });
    return;
  }

  if (request.method === "GET" && url.pathname === "/api/dashboard") {
    try {
      const editorialConfig = await runtime.editorialConfigs.findActive();
      const prompts = await runtime.prompts.listRecent(20);
      const sources = await runtime.sources.listSources();
      const promptImprovements = await runtime.promptImprovements.listRecent(20);
      const latestRun = (await runtime.agentRuns.listRecent(1))[0] ?? null;
      const latestResearchPacket = (await runtime.researchPackets.listRecent(1))[0] ?? null;
      const latestFactCheckReport = (await runtime.factCheckReports.listRecent(1))[0] ?? null;
      const latestDraft = (await runtime.drafts.listRecent(1))[0] ?? null;
      const latestEvaluation = (await runtime.evaluationReports.listRecent(1))[0] ?? null;
      sendJson(response, 200, {
        activeEditorialConfig: editorialConfig?.toJSON() ?? null,
        prompts: prompts.map((entry) => entry.toJSON()),
        sources: sources.map((entry) => entry.toJSON()),
        suggestions: [],
        promptImprovements: promptImprovements.map((entry) => entry.toJSON()),
        latestRun: latestRun?.toJSON() ?? null,
        latestResearchPacket: latestResearchPacket?.toJSON() ?? null,
        latestFactCheckReport: latestFactCheckReport?.toJSON() ?? null,
        latestDraft: latestDraft?.toJSON() ?? null,
        latestEvaluation: latestEvaluation?.toJSON() ?? null
      });
      return;
    } catch (error) {
      logger.error({ error }, "dashboard load failed");
      sendJson(response, 500, { error: error instanceof Error ? error.message : "Dashboard load failed" });
      return;
    }
  }

  if (request.method === "POST" && url.pathname === "/api/editorial-config") {
    try {
      const payload = await readJsonBody(request);
      const now = systemClock.now();
      const current = await runtime.editorialConfigs.findActive();
      await runtime.editorialConfigs.archiveActive(now);
      const config = EditorialConfig.create({
        id: current?.id ?? `editorial_${randomUUID()}`,
        name: readRequiredString(payload.name),
        status: "active",
        editorialPrompt: readRequiredString(payload.editorialPrompt),
        defaultTopics: readStringArray(payload.defaultTopics),
        discoveryEnabled: readBoolean(payload.discoveryEnabled) ?? true,
        maxSourceSuggestions: readRequiredNumber(payload.maxSourceSuggestions),
        defaultSourceScrapeArticleLimit: readRequiredNumber(payload.defaultSourceScrapeArticleLimit),
        factCheckEnabled: readBoolean(payload.factCheckEnabled) ?? true,
        maxRevisionCycles: readRequiredNumber(payload.maxRevisionCycles),
        maxSources: readRequiredNumber(payload.maxSources),
        minimumAcceptanceScore: readRequiredNumber(payload.minimumAcceptanceScore),
        humanReviewScoreThreshold: readRequiredNumber(payload.humanReviewScoreThreshold),
        promptImprovementEnabled: readBoolean(payload.promptImprovementEnabled) ?? true,
        promptImprovementAgentTypes: readStringArray(payload.promptImprovementAgentTypes) as EditorialConfig["promptImprovementAgentTypes"],
        promptImprovementMemoryLimit: readRequiredNumber(payload.promptImprovementMemoryLimit),
        promptImprovementEvaluationLimit: readRequiredNumber(payload.promptImprovementEvaluationLimit),
        autoApplyPromptImprovements: readBoolean(payload.autoApplyPromptImprovements) ?? false,
        createdAt: current?.toJSON().createdAt ?? now,
        updatedAt: now,
        activatedAt: now
      });
      await runtime.editorialConfigs.save(config);
      sendJson(response, 200, { ok: true, config: config.toJSON() });
      return;
    } catch (error) {
      logger.error({ error }, "editorial config save failed");
      sendJson(response, 500, { error: error instanceof Error ? error.message : "Editorial config save failed" });
      return;
    }
  }

  if (request.method === "POST" && url.pathname === "/api/prompts") {
    try {
      const payload = await readJsonBody(request);
      const creator = new CreatePromptVersionUseCase(runtime.prompts, systemClock);
      const prompt = await creator.execute({
        agentType: readRequiredString(payload.agentType) as Parameters<typeof creator.execute>[0]["agentType"],
        content: readRequiredString(payload.content),
        createdBy: readRequiredString(payload.createdBy)
      });

      const activate = readBoolean(payload.activate) ?? false;
      const finalPrompt = activate
        ? await new ActivatePromptVersionUseCase(runtime.prompts, systemClock).execute(prompt.id)
        : prompt;

      sendJson(response, 200, { ok: true, prompt: finalPrompt.toJSON() });
      return;
    } catch (error) {
      logger.error({ error }, "prompt save failed");
      sendJson(response, 500, { error: error instanceof Error ? error.message : "Prompt save failed" });
      return;
    }
  }

  if (request.method === "POST" && url.pathname === "/api/run") {
    try {
      const payload = await readJsonBody(request);
      const editorialConfig = await runtime.editorialConfigs.findActive();
      const articleUrl = readOptionalString(payload.articleUrl);
      const videoUrl = readOptionalString(payload.videoUrl);
      let sourceText = readOptionalString(payload.sourceText);

      if (!sourceText && videoUrl) {
        const transcript = await runtime.youtubeTranscripts.fetch(videoUrl);
        if (!transcript) {
          throw new Error(
            "Impossible d'extraire un transcript exploitable depuis cette video. Utilise un lien YouTube avec sous-titres ou colle le transcript dans le contenu source."
          );
        }
        sourceText = transcript.text;
      }

      const useCase = new RunEditorialWorkflowUseCase(
        runtime.agentRuns,
        runtime.prompts,
        runtime.sources,
        runtime.collector,
        runtime.researchPackets,
        runtime.factCheckReports,
        runtime.writer,
        runtime.drafts,
        runtime.evaluator,
        runtime.evaluationReports,
        systemClock
      );

      const output = await useCase.execute({
        topic: readOptionalString(payload.topic),
        format: toFormat(payload.format),
        factCheckEnabled: readBoolean(payload.factCheckEnabled) ?? editorialConfig?.factCheckEnabled ?? true,
        maxSources: readNumber(payload.maxSources) ?? editorialConfig?.maxSources,
        maxRevisionCycles: editorialConfig?.maxRevisionCycles,
        minimumAcceptanceScore: editorialConfig?.minimumAcceptanceScore,
        humanReviewScoreThreshold: editorialConfig?.humanReviewScoreThreshold,
        articleUrl,
        videoUrl,
        articleTitle: readOptionalString(payload.articleTitle),
        sourceText
      });

      let memories = null;
      let promptImprovementSuggestions: unknown[] = [];

      const recorder = new RecordAgentRunUseCase(
        runtime.agentRuns,
        runtime.factCheckReports,
        runtime.evaluationReports,
        runtime.memories,
        systemClock
      );
      memories = await recorder.execute(output.run.id);

      if (editorialConfig?.promptImprovementEnabled) {
        const improvementUseCase = new SuggestPromptImprovementsUseCase(
          runtime.prompts,
          runtime.memories,
          runtime.evaluationReports,
          runtime.promptImprovements,
          systemClock
        );

        for (const agentType of editorialConfig.promptImprovementAgentTypes) {
          const suggestions = await improvementUseCase.execute({
            agentType,
            memoryLimit: editorialConfig.promptImprovementMemoryLimit,
            evaluationLimit: editorialConfig.promptImprovementEvaluationLimit
          });
          promptImprovementSuggestions.push(...suggestions.map((suggestion) => suggestion.toJSON()));
        }
      }

      sendJson(response, 200, {
        run: output.run.toJSON(),
        researchPacket: output.researchPacket?.toJSON(),
        factCheckReport: output.factCheckReport?.toJSON(),
        finalDraft: output.finalDraft?.toJSON(),
        evaluationReports: output.evaluationReports.map((report) => report.toJSON()),
        operationalMemory: memories?.operationalMemory.toJSON(),
        strategicMemory: memories?.strategicMemory.toJSON(),
        promptImprovementSuggestions,
        publishedArticleId: null
      });
      return;
    } catch (error) {
      logger.error({ error }, "run failed");
      sendJson(response, 500, {
        error: error instanceof Error ? error.message : "Unknown run error"
      });
      return;
    }
  }

  if (request.method === "POST" && url.pathname === "/api/reset") {
    try {
      await runtime.resetDemoData();
      sendJson(response, 200, { ok: true });
      return;
    } catch (error) {
      logger.error({ error }, "reset failed");
      sendJson(response, 500, { error: error instanceof Error ? error.message : "Reset failed" });
      return;
    }
  }

  sendJson(response, 404, { error: "Not found" });
});

server.listen(port, () => {
  logger.info(
    {
      appEnv: env.APP_ENV,
      appUrl: env.APP_URL,
      port
    },
    "AI editorial loop API ready"
  );
});

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

function shutdown(): void {
  server.close(() => {
    db.close();
    process.exit(0);
  });
}

function setCorsHeaders(response: ServerResponse): void {
  response.setHeader("Access-Control-Allow-Origin", "*");
  response.setHeader("Access-Control-Allow-Methods", "GET,POST,OPTIONS");
  response.setHeader("Access-Control-Allow-Headers", "Content-Type");
}

function sendJson(response: ServerResponse, statusCode: number, payload: Record<string, unknown>): void {
  response.writeHead(statusCode, { "content-type": "application/json; charset=utf-8" });
  response.end(JSON.stringify(payload));
}

async function readJsonBody(request: IncomingMessage): Promise<Record<string, unknown>> {
  const chunks: Buffer[] = [];

  for await (const chunk of request) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }

  if (chunks.length === 0) {
    return {};
  }

  return JSON.parse(Buffer.concat(chunks).toString("utf8")) as Record<string, unknown>;
}

function resolvePort(appUrl: string): number {
  try {
    const port = new URL(appUrl).port;
    return port ? Number(port) : 3000;
  } catch {
    return 3000;
  }
}

function toFormat(value: unknown): ContentFormat | undefined {
  if (typeof value === "string" && (contentFormats as readonly string[]).includes(value)) {
    return value as ContentFormat;
  }

  return undefined;
}

function readBoolean(value: unknown): boolean | undefined {
  return typeof value === "boolean" ? value : undefined;
}

function readNumber(value: unknown): number | undefined {
  return typeof value === "number" ? value : undefined;
}

function readRequiredString(value: unknown): string {
  if (typeof value !== "string" || value.trim().length === 0) {
    throw new Error("Missing required string field.");
  }

  return value.trim();
}

function readOptionalString(value: unknown): string | undefined {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : undefined;
}

function readRequiredNumber(value: unknown): number {
  if (typeof value !== "number" || Number.isNaN(value)) {
    throw new Error("Missing required numeric field.");
  }

  return value;
}

function readStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value.filter((item): item is string => typeof item === "string" && item.trim().length > 0).map((item) => item.trim());
}
