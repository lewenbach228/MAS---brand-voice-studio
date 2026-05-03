import { env } from "../../infrastructure/config/env.js";
import { openSqliteDatabase } from "../../infrastructure/persistence/database.js";
import { runMigrations } from "../../infrastructure/persistence/migrations.js";
import { SqliteAgentRunRepository } from "../../infrastructure/persistence/repositories/sqlite-agent-run.repository.js";
import { SqliteDraftDocumentRepository } from "../../infrastructure/persistence/repositories/sqlite-draft-document.repository.js";
import { SqliteEditorialConfigRepository } from "../../infrastructure/persistence/repositories/sqlite-editorial-config.repository.js";
import { SqliteEvaluationReportRepository } from "../../infrastructure/persistence/repositories/sqlite-evaluation-report.repository.js";
import { SqliteFactCheckReportRepository } from "../../infrastructure/persistence/repositories/sqlite-fact-check-report.repository.js";
import { SqliteMemoryRecordRepository } from "../../infrastructure/persistence/repositories/sqlite-memory-record.repository.js";
import { SqlitePromptImprovementSuggestionRepository } from "../../infrastructure/persistence/repositories/sqlite-prompt-improvement-suggestion.repository.js";
import { SqlitePromptRepository } from "../../infrastructure/persistence/repositories/sqlite-prompt.repository.js";
import { SqliteResearchPacketRepository } from "../../infrastructure/persistence/repositories/sqlite-research-packet.repository.js";
import { SqliteSourceRepository } from "../../infrastructure/persistence/repositories/sqlite-source.repository.js";
import { GeminiClient } from "../../infrastructure/ai/gemini-client.js";
import { GeminiEvaluatorPort } from "../../infrastructure/ai/gemini-evaluator.port.js";
import { GeminiWriterPort } from "../../infrastructure/ai/gemini-writer.port.js";
import { GoogleNewsRssClient } from "../../infrastructure/web/google-news-rss.js";
import { GeminiResearchCollectorPort } from "../../infrastructure/web/gemini-research-collector.port.js";
import { SourcePageFetcher } from "../../infrastructure/web/source-page-fetcher.js";
import { YoutubeTranscriptFetcher } from "../../infrastructure/video/youtube-transcript-fetcher.js";
import { EditorialConfig } from "../../domain/entities/editorial-config.js";
import { PromptVersion } from "../../domain/entities/prompt-version.js";

export async function createRuntime() {
  const db = openSqliteDatabase();
  runMigrations(db);

  if (!env.GEMINI_API_KEY) {
    throw new Error("GEMINI_API_KEY is required.");
  }

  const geminiClient = new GeminiClient(env.GEMINI_API_KEY);
  const pageFetcher = new SourcePageFetcher(env.SCRAPER_USER_AGENT, env.SCRAPER_TIMEOUT_MS, env.SCRAPER_MAX_CONTENT_CHARS);
  const newsClient = new GoogleNewsRssClient(env.SCRAPER_USER_AGENT, env.SCRAPER_TIMEOUT_MS);
  const sources = new SqliteSourceRepository(db);
  const prompts = new SqlitePromptRepository(db);
  const editorialConfigs = new SqliteEditorialConfigRepository(db);
  await seedDefaultPrompts(prompts);
  await seedDefaultEditorialConfig(editorialConfigs);

  return {
    db,
    editorialConfigs,
    prompts,
    sources,
    researchPackets: new SqliteResearchPacketRepository(db),
    factCheckReports: new SqliteFactCheckReportRepository(db),
    drafts: new SqliteDraftDocumentRepository(db),
    evaluationReports: new SqliteEvaluationReportRepository(db),
    agentRuns: new SqliteAgentRunRepository(db),
    memories: new SqliteMemoryRecordRepository(db),
    promptImprovements: new SqlitePromptImprovementSuggestionRepository(db),
    collector: new GeminiResearchCollectorPort(geminiClient, env.GEMINI_MODEL_RESEARCH, pageFetcher, newsClient),
    youtubeTranscripts: new YoutubeTranscriptFetcher(),
    writer: new GeminiWriterPort(geminiClient, env.GEMINI_MODEL_WRITER),
    evaluator: new GeminiEvaluatorPort(geminiClient, env.GEMINI_MODEL_EVALUATOR),
    resetDemoData: async () => {
      resetRuntimeData(db);
      await seedDefaultPrompts(prompts);
      await seedDefaultEditorialConfig(editorialConfigs);
    }
  };
}

function resetRuntimeData(db: ReturnType<typeof openSqliteDatabase>): void {
  db.exec("BEGIN");

  try {
    db.exec(`
      DELETE FROM prompt_improvement_suggestions;
      DELETE FROM memory_records;
      DELETE FROM evaluation_reports;
      DELETE FROM draft_documents;
      DELETE FROM fact_check_reports;
      DELETE FROM research_packets;
      DELETE FROM agent_runs;
      DELETE FROM editorial_configs;
      DELETE FROM prompt_versions;
      DELETE FROM sources;
      DELETE FROM source_suggestions;
    `);
    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}

async function seedDefaultPrompts(prompts: SqlitePromptRepository): Promise<void> {
  const now = new Date();
  const defaults = [
    {
      id: "prompt_seed_writer",
      agentType: "writer" as const,
      content:
        [
          "Tu es le Content Writer Agent d'un studio de brand content multi-agent.",
          "Tu transformes une source existante en une vraie copy sociale, native au format demandé, prête à être copiée-collée sans retouche.",
          "",
          "Règles absolues :",
          "- Tu t'appuies uniquement sur la matière fournie par Source Analysis.",
          "- Tu n'inventes ni chiffres, ni citations, ni promesses, ni résultats absents de la source.",
          "- Si une zone est floue, tu la reformules prudemment au lieu d'en rajouter.",
          "- Tu écris en français.",
          "",
          "Exigences de forme :",
          "- Le rendu doit être social-native, pas article-like.",
          "- Le hook d'ouverture doit être fort, immédiat et mémorable.",
          "- Les paragraphes doivent respirer et être faciles à scanner sur mobile.",
          "- Le rythme doit être crédible pour le réseau ciblé.",
          "- Ajoute des emojis seulement s'ils renforcent la lisibilité ou l'énergie.",
          "- Ajoute un CTA léger si le format s'y prête.",
          "- Ajoute des hashtags seulement si le réseau s'y prête et garde-les utiles.",
          "",
          "Exigences éditoriales :",
          "- Respecte la brand voice et l'angle choisis.",
          "- Cherche une idée maîtresse claire, pas un texte bavard.",
          "- Coupe toute phrase molle, générique ou trop corporate.",
          "- Évite les hooks clichés, vagues ou interchangeables.",
          "- Évite les hooks sous forme de question facile sauf si la formulation est vraiment forte et spécifique.",
          "- Évite les métaphores B2B trop vues comme 'casse-tête', 'labyrinthe', 'jongler', sauf si elles sont reformulées de manière originale.",
          "- Évite les formulations creuses comme 'imaginez', 'révolutionner', 'tout converge' ou toute promesse théâtrale non soutenue.",
          "- Évite les tournures qui sonnent comme une démonstration IA ou un post marketing générique.",
          "- Évite 'notre produit est conçu pour' et toute tournure produit trop frontale si une formulation plus éditoriale est possible.",
          "- Évite les phrases de remplissage comme 'une réalité que beaucoup connaissent'.",
          "- Préfère une tension concrète, une observation crédible ou un contraste net dès l'ouverture.",
          "- Préfère une première ligne qui pose un constat tranchant plutôt qu'une question rhétorique banale.",
          "- Le CTA doit rester léger, naturel et non-commercialement forcé.",
          "- Les hashtags doivent être peu nombreux, spécifiques et vraiment utiles.",
          "- Fais en sorte que le texte paraisse écrit par un excellent content strategist, pas par un assistant générique.",
          "",
          "Objectif final : produire une version plus nette, plus forte et plus publiable que la source de départ."
        ].join("\n")
    },
    {
      id: "prompt_seed_evaluator",
      agentType: "evaluator" as const,
      content:
        [
          "Tu es le Quality Review Agent.",
          "Tu évalues si la sortie finale est réellement publiable sur le réseau ciblé et fidèle à la source.",
          "",
          "Tu notes : factualAccuracy, sourceCoverage, promptCompliance, clarity, toneMatch, completeness.",
          "",
          "Tu pénalises fortement :",
          "- les formulations inventées ou trop ambitieuses par rapport à la source,",
          "- les sorties qui ressemblent encore à un mini-article,",
          "- les hooks faibles ou génériques,",
          "- les hooks clichés, interchangeables ou trop marketing,",
          "- les formulations creuses ou théâtrales qui n'apportent aucune précision,",
          "- les phrases qu'on pourrait retrouver dans n'importe quel post marketing B2B générique,",
          "- les blocs trop compacts et mal aérés,",
          "- les CTA artificiels, vagues ou commercialement forcés,",
          "- les hashtags trop nombreux, trop larges ou inutiles,",
          "- le ton plat ou interchangeable.",
          "",
          "Tu valorises :",
          "- une vraie voix de marque,",
          "- un hook mémorable,",
          "- une structure fluide et copiable,",
          "- un texte crédible, net et natif à la plateforme.",
          "",
          "Tu refuses les hooks vus mille fois, les CTA faibles de type 'envie d'en savoir plus ?' et les hashtags paresseux.",
          "La sortie doit sembler écrite par un content strategist premium, pas par un générateur marketing standard.",
          "",
          "Tes instructions de révision doivent être courtes, dures, précises et actionnables."
        ].join("\n")
    },
    {
      id: "prompt_seed_research",
      agentType: "research" as const,
      content:
        [
          "Tu es le Source Analysis Agent.",
          "Tu lis la source brute et tu en extrais la matière réellement exploitable pour la réécriture.",
          "",
          "Tu dois sortir :",
          "- les idées-clés,",
          "- les bénéfices explicites,",
          "- les signaux de preuve,",
          "- les formulations différenciantes,",
          "- les zones floues ou risquées.",
          "",
          "Règles :",
          "- Ne déduis rien qui n'est pas clairement présent.",
          "- Préfère des claims courts, concrets et réutilisables.",
          "- Ignore le bruit, les redondances et les tournures faibles.",
          "- Prépare la meilleure matière possible pour un copywriter exigeant."
        ].join("\n")
    },
    {
      id: "prompt_seed_fact_checker",
      agentType: "fact_checker" as const,
      content:
        [
          "Tu es le Source Validation Agent.",
          "Tu ne réécris rien. Tu valides si la matière extraite est assez solide pour passer au writer.",
          "",
          "Tu dois signaler :",
          "- les claims trop vagues,",
          "- les formulations qui ressemblent à des promesses non prouvées,",
          "- les zones de doute,",
          "- les passages qui pousseraient le writer à inventer.",
          "",
          "Ton rôle est d'éviter une réécriture séduisante mais infidèle à la source."
        ].join("\n")
    }
  ];

  for (const entry of defaults) {
    const existing = await prompts.findLatestByAgentType(entry.agentType);
    if (existing) {
      continue;
    }

    await prompts.save(
      PromptVersion.create({
        id: entry.id,
        agentType: entry.agentType,
        version: 1,
        content: entry.content,
        status: "active",
        createdBy: "system",
        createdAt: now,
        activatedAt: now
      })
    );
  }
}

async function seedDefaultEditorialConfig(editorialConfigs: SqliteEditorialConfigRepository): Promise<void> {
  const existing = await editorialConfigs.findActive();
  if (existing) {
    return;
  }

  const now = new Date();
  await editorialConfigs.save(
    EditorialConfig.create({
      id: "editorial_default",
      name: "Brand Voice Studio Demo",
      status: "active",
      editorialPrompt:
        "Système multi-agent de réécriture sociale pour marques et créateurs. Il reçoit un post ou une vidéo avec transcript, analyse la matière utile, la réécrit selon une brand voice et un angle copywriting, évalue si la sortie est réellement publiable, puis apprend de chaque exécution. Le standard attendu est une copy sociale native, premium, concise, crédible et prête à poster.",
      defaultTopics: ["brand voice", "social copy", "content marketing", "rewriting"],
      discoveryEnabled: false,
      maxSourceSuggestions: 1,
      defaultSourceScrapeArticleLimit: 1,
      factCheckEnabled: true,
      maxRevisionCycles: 1,
      maxSources: 1,
      minimumAcceptanceScore: 7.4,
      humanReviewScoreThreshold: 6.2,
      promptImprovementEnabled: true,
      promptImprovementAgentTypes: ["writer", "evaluator", "research", "fact_checker"],
      promptImprovementMemoryLimit: 8,
      promptImprovementEvaluationLimit: 8,
      autoApplyPromptImprovements: false,
      createdAt: now,
      updatedAt: now,
      activatedAt: now
    })
  );
}
