import { RunEditorialWorkflowUseCase } from "../src/application/use-cases/run-editorial-workflow.use-case.js";
import { createRuntime } from "../src/interfaces/cli/runtime.js";
import { systemClock } from "../src/shared/time/clock.js";

const topic =
  process.argv.slice(2).join(" ").trim() ||
  "Manchester United defaite contre Liverpool critiques de Ten Hag reaction supporters";

const runtime = await createRuntime();

try {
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
    topic,
    format: "article",
    factCheckEnabled: true,
    maxRevisionCycles: 1,
    maxSources: 4
  });

  const research = output.researchPacket?.toJSON();
  const factCheck = output.factCheckReport?.toJSON();
  const finalDraft = output.finalDraft?.toJSON();
  const finalEvaluation = output.evaluationReports.at(-1)?.toJSON();

  console.log(
    JSON.stringify(
      {
        topic,
        run: output.run.toJSON(),
        researchSummary: research
          ? {
              facts: research.facts.length,
              unknowns: research.unknowns,
              sourceUrls: Array.from(new Set(research.facts.flatMap((fact) => fact.sourceUrls)))
            }
          : null,
        factCheckSummary: factCheck
          ? {
              approved: factCheck.approved,
              score: factCheck.score,
              issues: factCheck.issues
            }
          : null,
        finalDraftSummary: finalDraft
          ? {
              status: finalDraft.status,
              title: finalDraft.title,
              sourceUrls: finalDraft.sourceUrls,
              warnings: finalDraft.warnings
            }
          : null,
        finalEvaluationSummary: finalEvaluation
          ? {
              approved: finalEvaluation.approved,
              decision: finalEvaluation.decision,
              scoreGlobal: finalEvaluation.scoreGlobal,
              blockingIssues: finalEvaluation.blockingIssues,
              revisionInstructions: finalEvaluation.revisionInstructions
            }
          : null
      },
      null,
      2
    )
  );
} catch (error) {
  console.error("DEBUG_RUN_FAILED");
  console.error(error instanceof Error ? error.stack ?? error.message : error);
  process.exitCode = 1;
} finally {
  runtime.db.close();
}
