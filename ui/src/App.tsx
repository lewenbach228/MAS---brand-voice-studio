import { startTransition, useEffect, useState, type FormEvent, type ReactNode } from "react";
import {
  Activity,
  CheckCircle2,
  Clock3,
  Database,
  FileText,
  Gauge,
  Info,
  ListChecks,
  PauseCircle,
  PenTool,
  RadioTower,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
  XCircle
} from "lucide-react";
import {
  createPromptVersion,
  loadDashboardSnapshot,
  resetDemoData,
  runWorkflow,
  saveEditorialConfig,
  type DashboardSnapshot,
  type EditorialConfigView,
  type PromptView
} from "./lib/dashboard.js";
import { readCloudStatus, type CloudStatus } from "./lib/cloud-status.js";

type PromptStudioForm = {
  readonly createdBy: string;
  readonly writer: string;
  readonly evaluator: string;
  readonly research: string;
  readonly factChecker: string;
};

type EditorialConfigForm = {
  readonly name: string;
  readonly editorialPrompt: string;
  readonly defaultTopics: string;
  readonly factCheckEnabled: boolean;
  readonly maxRevisionCycles: string;
  readonly minimumAcceptanceScore: string;
  readonly promptImprovementEnabled: boolean;
};

type RewriteLaunchForm = {
  readonly sourceMode: "post" | "video";
  readonly videoUrl: string;
  readonly objectiveKey: "aida" | "pas" | "bab" | "storytelling" | "thought_leadership" | "social_proof";
  readonly sourceText: string;
  readonly format: "linkedin_post" | "facebook_post" | "instagram_caption" | "x_thread" | "newsletter_intro";
  readonly factCheckEnabled: boolean;
};

type AppTab = "produce" | "prompts" | "history";

const initialPromptStudioForm: PromptStudioForm = {
  createdBy: "ux_console",
  writer: "",
  evaluator: "",
  research: "",
  factChecker: ""
};

const initialEditorialConfigForm: EditorialConfigForm = {
  name: "Demo de boucle editoriale IA",
  editorialPrompt:
    "Système multi-agent de création de contenu qui prend un post existant ou une vidéo avec transcript, en extrait les faits, le réécrit selon une ligne éditoriale ou une brand voice, l'évalue puis apprend de ses exécutions.",
  defaultTopics: "content,brand,rewriting,editorial,social",
  factCheckEnabled: true,
  maxRevisionCycles: "1",
  minimumAcceptanceScore: "8",
  promptImprovementEnabled: true
};

const initialRewriteLaunchForm: RewriteLaunchForm = {
  sourceMode: "post",
  videoUrl: "",
  objectiveKey: "aida",
  sourceText:
    "Notre produit aide les equipes a centraliser leurs operations marketing. Les utilisateurs gagnent du temps, suivent leurs campagnes en un seul endroit et reduisent les erreurs de coordination.",
  format: "linkedin_post",
  factCheckEnabled: true
};

const formatOptions = [
  { key: "linkedin_post", label: "LinkedIn", icon: <LinkedInIcon /> },
  { key: "facebook_post", label: "Facebook", icon: <FacebookIcon /> },
  { key: "instagram_caption", label: "Instagram", icon: <InstagramIcon /> },
  { key: "x_thread", label: "X / Thread", icon: <XSocialIcon /> },
  { key: "newsletter_intro", label: "Newsletter", icon: <NewsletterIcon /> }
] as const;

const objectiveOptions = [
  {
    key: "aida",
    label: "AIDA",
    hint: "Attention, intérêt, désir, action"
  },
  {
    key: "pas",
    label: "PAS",
    hint: "Problème, agitation, solution"
  },
  {
    key: "bab",
    label: "BAB",
    hint: "Avant, apres, pont"
  },
  {
    key: "storytelling",
    label: "Storytelling",
    hint: "Narratif, personnel, mémorable"
  },
  {
    key: "thought_leadership",
    label: "Autorite",
    hint: "Expertise, point de vue, crédibilité"
  },
  {
    key: "social_proof",
    label: "Preuve sociale",
    hint: "Résultats, preuve, confiance"
  }
] as const;

export function App() {
  const [cloudStatus, setCloudStatus] = useState<CloudStatus>({
    configured: false,
    connected: false,
    label: "API locale indisponible"
  });
  const [snapshot, setSnapshot] = useState<DashboardSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [mutating, setMutating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [promptStudioForm, setPromptStudioForm] = useState<PromptStudioForm>(initialPromptStudioForm);
  const [editorialConfigForm, setEditorialConfigForm] = useState<EditorialConfigForm>(initialEditorialConfigForm);
  const [rewriteLaunchForm, setRewriteLaunchForm] = useState<RewriteLaunchForm>(initialRewriteLaunchForm);
  const [activeTab, setActiveTab] = useState<AppTab>("produce");
  const [previewStepIndex, setPreviewStepIndex] = useState(0);

  useEffect(() => {
    void refresh();
  }, []);

  useEffect(() => {
    if (!mutating) {
      setPreviewStepIndex(0);
      return;
    }

    const interval = window.setInterval(() => {
      setPreviewStepIndex((current) => Math.min(current + 1, demoFlowSteps.length - 1));
    }, 950);

    return () => window.clearInterval(interval);
  }, [mutating]);

  async function refresh(): Promise<void> {
    setLoading(true);
    setError(null);

    try {
      const [status, data] = await Promise.all([readCloudStatus(), loadDashboardSnapshot()]);
      startTransition(() => {
        setCloudStatus(status);
        setSnapshot(data);
        setEditorialConfigForm(toEditorialConfigForm(data?.activeEditorialConfig));
        setPromptStudioForm(toPromptStudioForm(data?.prompts));
      });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Impossible de charger le dashboard.");
    } finally {
      setLoading(false);
    }
  }

  async function handleSaveEditorialConfig(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setMutating(true);
    setError(null);

    try {
      await saveEditorialConfig({
        name: editorialConfigForm.name.trim(),
        editorialPrompt: editorialConfigForm.editorialPrompt.trim(),
        defaultTopics: splitTopics(editorialConfigForm.defaultTopics),
        discoveryEnabled: false,
        maxSourceSuggestions: 1,
        defaultSourceScrapeArticleLimit: 3,
        factCheckEnabled: editorialConfigForm.factCheckEnabled,
        maxRevisionCycles: Number(editorialConfigForm.maxRevisionCycles),
        maxSources: 4,
        minimumAcceptanceScore: Number(editorialConfigForm.minimumAcceptanceScore),
        humanReviewScoreThreshold: 6.5,
        promptImprovementEnabled: editorialConfigForm.promptImprovementEnabled,
        promptImprovementAgentTypes: ["writer", "evaluator", "research", "fact_checker"],
        promptImprovementMemoryLimit: 10,
        promptImprovementEvaluationLimit: 10,
        autoApplyPromptImprovements: false
      });
      await refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Impossible d'enregistrer la configuration editoriale.");
    } finally {
      setMutating(false);
    }
  }

  async function handleSavePromptStudio(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setMutating(true);
    setError(null);

    try {
      const createdBy = promptStudioForm.createdBy.trim() || "ux_console";
      const promptEntries = [
        { agentType: "writer" as const, content: promptStudioForm.writer },
        { agentType: "evaluator" as const, content: promptStudioForm.evaluator },
        { agentType: "research" as const, content: promptStudioForm.research },
        { agentType: "fact_checker" as const, content: promptStudioForm.factChecker }
      ].filter((entry) => entry.content.trim().length > 0);

      if (promptEntries.length === 0) {
        throw new Error("Saisis au moins un prompt avant d'enregistrer.");
      }

      for (const entry of promptEntries) {
        await createPromptVersion({
          agentType: entry.agentType,
          content: entry.content.trim(),
          createdBy,
          activate: true
        });
      }

      await refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Impossible d'enregistrer les prompts.");
    } finally {
      setMutating(false);
    }
  }

  async function handleRunWorkflow(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setMutating(true);
    setError(null);

    try {
      if (
        (rewriteLaunchForm.sourceMode === "post" && rewriteLaunchForm.sourceText.trim().length === 0) ||
        (rewriteLaunchForm.sourceMode === "video" && rewriteLaunchForm.videoUrl.trim().length === 0)
      ) {
        throw new Error(
          rewriteLaunchForm.sourceMode === "post"
            ? "Colle un post de reference avant de lancer le run."
            : "Colle un lien video avant de lancer le run."
        );
      }

      await runWorkflow({
        topic: buildObjectivePrompt(rewriteLaunchForm),
        videoUrl: rewriteLaunchForm.videoUrl.trim() || undefined,
        articleTitle: buildObjectivePrompt(rewriteLaunchForm),
        sourceText: rewriteLaunchForm.sourceMode === "post" ? rewriteLaunchForm.sourceText.trim() || undefined : undefined,
        format: rewriteLaunchForm.format,
        factCheckEnabled: rewriteLaunchForm.factCheckEnabled,
        maxSources: snapshot?.activeEditorialConfig?.maxSources
      });
      await refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Impossible de lancer le run editorial.");
    } finally {
      setMutating(false);
    }
  }

  async function handleResetDemo(): Promise<void> {
    setMutating(true);
    setError(null);

    try {
      await resetDemoData();
      setRewriteLaunchForm(initialRewriteLaunchForm);
      await refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Impossible de réinitialiser la base de démo.");
    } finally {
      setMutating(false);
    }
  }

  const activePrompts = snapshot?.prompts.filter((prompt) => prompt.status === "active") ?? [];
  const promptImprovements = snapshot?.promptImprovements ?? [];
  const latestRun = snapshot?.latestRun;
  const latestResearchPacket = snapshot?.latestResearchPacket;
  const latestFactCheck = snapshot?.latestFactCheckReport;
  const latestDraft = snapshot?.latestDraft;
  const latestEvaluation = snapshot?.latestEvaluation;
  const completedSteps = latestRun?.steps.filter((step) => step.status === "completed").length ?? 0;
  const latestDraftSocialCopy = latestDraft ? toSocialCopy(latestDraft) : "";

  return (
    <main className="app-shell">
      <section className="topbar" aria-label="Pilotage">
        <div>
          <p className="eyebrow">Boucle editoriale IA</p>
          <h1>Brand Voice Studio</h1>
          <p className="hero-copy">
            Une démo portfolio d'un système multi-agent qui transforme un contenu source en copy sociale, l'évalue, puis apprend de chaque exécution.
          </p>
        </div>
        <div className="run-summary">
          <SummaryItem label="Prompts actifs" value={String(activePrompts.length)} />
          <SummaryItem label="Etapes finies" value={String(completedSteps)} />
          <SummaryItem
            label="Dernier run"
            value={latestRun ? formatRunStatus(latestRun.status) : "Aucun"}
            tone={latestRun?.status === "approved" ? "success" : mutating ? "running" : "default"}
          />
          <SummaryItem label="Formats sociaux" value="5" />
        </div>
      </section>

      <section className={`cloud-banner ${cloudStatus.connected ? "connected" : ""}`}>
        <RadioTower size={18} />
        <span>{cloudStatus.label}</span>
        <div className="banner-actions">
          <button className="secondary-button" type="button" onClick={() => void handleResetDemo()} disabled={loading || mutating}>
            Reinitialiser la demo
          </button>
          <button className="secondary-button" type="button" onClick={() => void refresh()} disabled={loading || mutating}>
            <RefreshCw size={16} />
            Rafraîchir
          </button>
        </div>
      </section>

      {error ? <section className="error-banner">{error}</section> : null}

      <section className="tabs-strip" aria-label="Navigation">
        <TabButton active={activeTab === "produce"} label="Production" onClick={() => setActiveTab("produce")} />
        <TabButton active={activeTab === "prompts"} label="Prompts" onClick={() => setActiveTab("prompts")} />
        <TabButton active={activeTab === "history"} label="Historique" onClick={() => setActiveTab("history")} />
      </section>

      {activeTab === "produce" ? (
        <section className="simple-grid">
          <div className="panel flow-panel">
            <SectionTitle icon={<ListChecks />} title="Workflow des agents" />
            <p className="panel-copy">
              Vue portfolio du dernier run. Chaque nœud montre quel agent a pris la main, combien de temps il a travaillé et à quel moment le cycle redémarre.
            </p>
            <div className="flow-legend" aria-label="Legende du workflow">
              <LegendPill tone="done" label="terminé" />
              <LegendPill tone="active" label="en cours" />
              <LegendPill tone="queued" label="en attente" />
            </div>
            <AgentFlowBoard
              run={latestRun}
              researchPacket={latestResearchPacket}
              factCheckReport={latestFactCheck}
              draft={latestDraft}
              evaluation={latestEvaluation}
              isRunningPreview={mutating}
              previewStepIndex={previewStepIndex}
            />
          </div>

          <div className="panel">
            <SectionTitle icon={<Activity />} title="Lancer un run" />
            <p className="panel-copy">
              Choisis un post ou une vidéo, définis l'angle de marque, puis laisse les agents l'analyser, le réécrire, le vérifier et apprendre du résultat.
            </p>
            <form className="source-form" onSubmit={(event) => void handleRunWorkflow(event)}>
              <label>
                <span>Type de source</span>
                <div className="source-mode-strip" role="radiogroup" aria-label="Type de source">
                  <button
                    className={`objective-chip ${rewriteLaunchForm.sourceMode === "post" ? "selected" : ""}`}
                    type="button"
                    aria-pressed={rewriteLaunchForm.sourceMode === "post"}
                    onClick={() =>
                      setRewriteLaunchForm({
                        ...rewriteLaunchForm,
                        sourceMode: "post"
                      })
                    }
                  >
                    <strong>Post</strong>
                  </button>
                  <button
                    className={`objective-chip ${rewriteLaunchForm.sourceMode === "video" ? "selected" : ""}`}
                    type="button"
                    aria-pressed={rewriteLaunchForm.sourceMode === "video"}
                    onClick={() =>
                      setRewriteLaunchForm({
                        ...rewriteLaunchForm,
                        sourceMode: "video"
                      })
                    }
                  >
                    <strong>Vidéo</strong>
                  </button>
                </div>
              </label>
              <div className="form-span-2">
                <span className="field-label">Format social</span>
                <div className="format-strip" role="radiogroup" aria-label="Format social">
                  {formatOptions.map((option) => (
                    <button
                      key={option.key}
                      className={`format-chip ${rewriteLaunchForm.format === option.key ? "selected" : ""}`}
                      type="button"
                      title={option.label}
                      aria-label={option.label}
                      aria-pressed={rewriteLaunchForm.format === option.key}
                      onClick={() =>
                        setRewriteLaunchForm({
                          ...rewriteLaunchForm,
                          format: option.key
                        })
                      }
                    >
                      <span className="choice-icon">{option.icon}</span>
                    </button>
                  ))}
                </div>
              </div>
              <div className="form-span-2">
                <span className="field-label">Angle de copywriting</span>
                <div className="objective-strip" role="radiogroup" aria-label="Angle de copywriting">
                  {objectiveOptions.map((option) => (
                    <button
                      key={option.key}
                      className={`objective-chip ${rewriteLaunchForm.objectiveKey === option.key ? "selected" : ""}`}
                      type="button"
                      title={option.hint}
                      aria-label={`${option.label}: ${option.hint}`}
                      aria-pressed={rewriteLaunchForm.objectiveKey === option.key}
                      onClick={() =>
                        setRewriteLaunchForm({
                          ...rewriteLaunchForm,
                          objectiveKey: option.key
                        })
                      }
                    >
                      <strong>{option.label}</strong>
                    </button>
                  ))}
                </div>
              </div>
              {rewriteLaunchForm.sourceMode === "post" ? (
                <label className="form-span-2">
                  <span>Post de reference</span>
                  <textarea
                    rows={8}
                    value={rewriteLaunchForm.sourceText}
                    onChange={(event) => setRewriteLaunchForm({ ...rewriteLaunchForm, sourceText: event.target.value })}
                    placeholder="Colle ici le post de reference"
                  />
                </label>
              ) : (
                <label className="form-span-2">
                  <span>Lien video YouTube</span>
                  <input
                    type="url"
                    value={rewriteLaunchForm.videoUrl}
                    onChange={(event) => setRewriteLaunchForm({ ...rewriteLaunchForm, videoUrl: event.target.value })}
                    placeholder="https://youtube.com/..."
                  />
                </label>
              )}
              <label className="checkbox-row">
                <input
                  type="checkbox"
                  checked={rewriteLaunchForm.factCheckEnabled}
                  onChange={(event) =>
                    setRewriteLaunchForm({ ...rewriteLaunchForm, factCheckEnabled: event.target.checked })
                  }
                />
                <span>Activer la validation source</span>
              </label>
              <button type="submit" disabled={mutating || loading}>
                Lancer un run
              </button>
            </form>
            <div className="run-hint">
              <span>Cas d'usage</span>
              <strong>Reecriture de contenu de marque et social</strong>
              <p>Le système prend une matière existante et la transforme selon tes prompts éditoriaux et le format social demandé.</p>
              <p>{objectiveExpectation(rewriteLaunchForm.objectiveKey)}</p>
              <p>{formatExpectation(rewriteLaunchForm.format)}</p>
            </div>
          </div>

          <div className="panel draft-panel">
            <SectionTitle icon={<FileText />} title="Dernière réécriture" />
            {latestDraft ? (
              <>
                <div className="draft-head">
                  <span>{formatLabel(latestDraft.format)}</span>
                  <strong>{latestDraft.title}</strong>
                </div>
                {isSocialFormat(latestDraft.format) ? (
                  <div className="social-output-card">
                    <div className="social-output-head">
                      <span>Copie prete a coller</span>
                      <button
                        className="secondary-button"
                        type="button"
                        onClick={() => void navigator.clipboard.writeText(latestDraftSocialCopy)}
                      >
                        Copier
                      </button>
                    </div>
                    <pre className="social-copy-block">{latestDraftSocialCopy}</pre>
                  </div>
                ) : null}
                {isSocialFormat(latestDraft.format)
                  ? null
                  : latestDraft.sections.map((section, index) => (
                      <div className="draft-section" key={`${section.title}-${index}`}>
                        <h3>{section.title}</h3>
                        <p>{section.content}</p>
                      </div>
                    ))}
                {latestDraft.warnings[0] ? <div className="warning-strip">{latestDraft.warnings.join(" ")}</div> : null}
              </>
            ) : (
              <EmptyState text="Aucune réécriture enregistrée." />
            )}
          </div>

        </section>
      ) : null}

      {activeTab === "prompts" ? (
        <section className="simple-grid">
          <div className="panel">
            <SectionTitle icon={<Sparkles />} title="Doctrine éditoriale" />
            <p className="panel-copy">
              Définis ici la vision du studio : niveau d’exigence, seuil de publication et comportement global du système. Les rôles précis des agents vivent juste à droite.
            </p>
            <div className="prompt-tip-grid">
              <div className="prompt-tip-card">
                <span>Réglage démo</span>
                <strong>1 cycle, validation active</strong>
                <p>Le workflow reste lisible à l’écran et montre un passage de relais net entre les agents.</p>
              </div>
              <div className="prompt-tip-card">
                <span>Seuil conseillé</span>
                <strong>7,4/10 minimum</strong>
                <p>Assez exigeant pour paraître sérieux, sans casser la majorité des sorties pendant la démo.</p>
              </div>
            </div>
            <form className="source-form" onSubmit={(event) => void handleSaveEditorialConfig(event)}>
              <label>
                <span>Nom du studio</span>
                <input value={editorialConfigForm.name} onChange={(event) => setEditorialConfigForm({ ...editorialConfigForm, name: event.target.value })} required />
              </label>
              <label>
                <span>Territoires éditoriaux</span>
                <input
                  value={editorialConfigForm.defaultTopics}
                  onChange={(event) => setEditorialConfigForm({ ...editorialConfigForm, defaultTopics: event.target.value })}
                  placeholder="marque,social,marketing,leadership d'idee"
                  required
                />
              </label>
              <label className="form-span-2">
                <span>Doctrine globale</span>
                <textarea
                  rows={6}
                  value={editorialConfigForm.editorialPrompt}
                  onChange={(event) => setEditorialConfigForm({ ...editorialConfigForm, editorialPrompt: event.target.value })}
                  required
                />
              </label>
              <label>
                <span>Seuil de publication</span>
                <input
                  type="number"
                  min="0"
                  max="10"
                  step="0.1"
                  value={editorialConfigForm.minimumAcceptanceScore}
                  onChange={(event) => setEditorialConfigForm({ ...editorialConfigForm, minimumAcceptanceScore: event.target.value })}
                  required
                />
              </label>
              <label className="checkbox-row">
                <input type="checkbox" checked={editorialConfigForm.factCheckEnabled} onChange={(event) => setEditorialConfigForm({ ...editorialConfigForm, factCheckEnabled: event.target.checked })} />
                <span>Validation source active</span>
              </label>
              <label>
                <span>Cycles max de révision</span>
                <input
                  type="number"
                  min="1"
                  max="6"
                  value={editorialConfigForm.maxRevisionCycles}
                  onChange={(event) => setEditorialConfigForm({ ...editorialConfigForm, maxRevisionCycles: event.target.value })}
                  required
                />
              </label>
              <label className="checkbox-row">
                <input type="checkbox" checked={editorialConfigForm.promptImprovementEnabled} onChange={(event) => setEditorialConfigForm({ ...editorialConfigForm, promptImprovementEnabled: event.target.checked })} />
                <span>Boucle d'apprentissage active</span>
              </label>
              <button type="submit" disabled={mutating || loading}>
                Enregistrer la doctrine
              </button>
            </form>
          </div>

          <div className="panel">
            <SectionTitle icon={<FileText />} title="Prompts de production" />
            <p className="panel-copy">
              Ici, tu règles la personnalité exacte du pipeline. Pour la démo, vise des agents courts, durs et orientés qualité de sortie, pas des prompts encyclopédiques.
            </p>
            <form className="source-form" onSubmit={(event) => void handleSavePromptStudio(event)}>
              <label>
                <span>Auteur des prompts</span>
                <input
                  value={promptStudioForm.createdBy}
                  onChange={(event) => setPromptStudioForm({ ...promptStudioForm, createdBy: event.target.value })}
                  required
                />
              </label>
              <label className="form-span-2">
                <span>Redaction</span>
                <textarea
                  rows={8}
                  value={promptStudioForm.writer}
                  onChange={(event) => setPromptStudioForm({ ...promptStudioForm, writer: event.target.value })}
                />
                <small className="prompt-help">Le plus important : hook, structure native au réseau, ton de marque, zéro sortie qui ressemble à un article.</small>
              </label>
              <label className="form-span-2">
                <span>Evaluation</span>
                <textarea
                  rows={7}
                  value={promptStudioForm.evaluator}
                  onChange={(event) => setPromptStudioForm({ ...promptStudioForm, evaluator: event.target.value })}
                />
                <small className="prompt-help">Il doit être sévère sur la qualité de publication, pas seulement sur la factualité.</small>
              </label>
              <label className="form-span-2">
                <span>Analyse de la source</span>
                <textarea
                  rows={6}
                  value={promptStudioForm.research}
                  onChange={(event) => setPromptStudioForm({ ...promptStudioForm, research: event.target.value })}
                />
                <small className="prompt-help">Son rôle est d’extraire la meilleure matière possible à partir de la source brute.</small>
              </label>
              <label className="form-span-2">
                <span>Validation de la source</span>
                <textarea
                  rows={6}
                  value={promptStudioForm.factChecker}
                  onChange={(event) => setPromptStudioForm({ ...promptStudioForm, factChecker: event.target.value })}
                />
                <small className="prompt-help">Il doit éviter les affirmations vagues et les promesses que l'agent de rédaction pourrait amplifier à tort.</small>
              </label>
              <button type="submit" disabled={mutating || loading}>
                Enregistrer les prompts
              </button>
            </form>
          </div>
        </section>
      ) : null}

      {activeTab === "history" ? (
        <section className="simple-grid">
          <div className="panel">
            <SectionTitle icon={<PenTool />} title="Objectif du dernier run" />
            {latestRun ? <RunTopicCard run={latestRun} /> : <EmptyState text="Aucun run lance pour le moment." />}
          </div>

          <div className="panel flow-panel">
            <SectionTitle icon={<Activity />} title="Timeline du dernier run" />
            {latestRun ? (
              <div className="agent-list">
                {latestRun.steps.map((step, index) => (
                  <AgentRow key={`${step.name}-${index}`} step={step} index={index + 1} />
                ))}
              </div>
            ) : (
              <EmptyState text="Aucun run enregistre pour le moment." />
            )}
          </div>

          <div className="panel">
            <SectionTitle icon={<Search />} title="Source analysée" />
            {latestResearchPacket ? <ResearchPacketCard packet={latestResearchPacket} /> : <EmptyState text="Aucune source analysée disponible." />}
          </div>

          <div className="panel">
            <SectionTitle icon={<ShieldCheck />} title="Validation de la source" />
            {latestFactCheck ? <FactCheckCard report={latestFactCheck} /> : <EmptyState text="Aucun rapport de validation source." />}
          </div>

          <div className="panel">
            <SectionTitle icon={<Database />} title="Sortie finale" />
            {latestDraft ? <FinalDraftCard draft={latestDraft} evaluation={latestEvaluation} /> : <EmptyState text="Aucune sortie finale disponible." />}
          </div>

          <div className="panel evaluation-panel">
            <SectionTitle icon={<Gauge />} title="Dernière évaluation" />
            {latestEvaluation ? (
              <>
                <div className="evaluation-score">
                  <span>Verdict</span>
                  <strong>{formatEvaluationDecision(latestEvaluation.decision)}</strong>
                  <p>Score global: {latestEvaluation.scoreGlobal}/10</p>
                </div>
                <div className="criteria-grid">
                  {Object.entries(latestEvaluation.criteria).map(([name, value]) => (
                    <Metric key={name} icon={<CheckCircle2 />} label={formatCriteriaLabel(name)} value={String(value)} />
                  ))}
                </div>
                <div className="revision-note">{latestEvaluation.revisionInstructions.join(" ") || "Aucune instruction de revision."}</div>
              </>
            ) : (
              <EmptyState text="Aucune évaluation disponible." />
            )}
          </div>

          <div className="panel">
            <SectionTitle icon={<Sparkles />} title="Boucle d'apprentissage" />
            {promptImprovements.length > 0 ? (
              <div className="learning-list">
                {promptImprovements.slice(0, 4).map((suggestion) => (
                  <article className="learning-card" key={suggestion.id}>
                    <span>
                      {formatSuggestionAgentType(suggestion.agentType)} - {formatSuggestionStatus(suggestion.status)}
                    </span>
                    <strong>{suggestion.title}</strong>
                    <p>{suggestion.rationale}</p>
                    <p>{suggestion.expectedImpact}</p>
                  </article>
                ))}
              </div>
            ) : (
              <EmptyState text="Aucune suggestion de correction de prompt disponible." />
            )}
          </div>
        </section>
      ) : null}
    </main>
  );
}

function TabButton({
  active,
  label,
  onClick
}: {
  active: boolean;
  label: string;
  onClick: () => void;
}) {
  return (
    <button className={`tab-button ${active ? "active" : ""}`} type="button" onClick={onClick}>
      {label}
    </button>
  );
}

function SummaryItem({
  label,
  value,
  tone = "default"
}: {
  label: string;
  value: string;
  tone?: "default" | "success" | "running";
}) {
  return (
    <div className={`summary-card ${tone}`}>
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

function SectionTitle({ icon, title }: { icon: ReactNode; title: string }) {
  return (
    <div className="section-title">
      {icon}
      <h2>{title}</h2>
    </div>
  );
}

function Metric({ icon, label, value }: { icon: ReactNode; label: string; value: string }) {
  return (
    <div className="metric">
      {icon}
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

function AgentRow({
  step,
  index
}: {
  step: {
    readonly name: string;
    readonly status: string;
    readonly durationMs: number;
    readonly outputId?: string;
    readonly message?: string;
  };
  index: number;
}) {
  const Icon = step.status === "completed" ? CheckCircle2 : step.status === "running" ? Clock3 : step.status === "failed" ? XCircle : PauseCircle;

  return (
    <article className={`agent-row ${toStepClass(step.status)}`}>
      <div className="agent-index">{index.toString().padStart(2, "0")}</div>
      <div className="agent-body">
        <div>
          <h3>{displayStepName(step.name)}</h3>
          <span>{formatStepStatus(step.status)}</span>
        </div>
        {step.message ? <p>{displayStepSummary(step.name, step.message)}</p> : null}
      </div>
      <div className="agent-meta">
        <strong>{formatDuration(step.durationMs)}</strong>
        <Icon size={21} />
      </div>
    </article>
  );
}

function AgentFlowBoard({
  run,
  researchPacket,
  factCheckReport,
  draft,
  evaluation,
  isRunningPreview,
  previewStepIndex
}: {
  run: DashboardSnapshot["latestRun"];
  researchPacket: DashboardSnapshot["latestResearchPacket"];
  factCheckReport: DashboardSnapshot["latestFactCheckReport"];
  draft: DashboardSnapshot["latestDraft"];
  evaluation: DashboardSnapshot["latestEvaluation"];
  isRunningPreview: boolean;
  previewStepIndex: number;
}) {
  const [expandedStepKey, setExpandedStepKey] = useState<string | null>(null);
  const steps = isRunningPreview ? buildPreviewSteps(previewStepIndex) : run?.steps ?? [];
  const isPreviewOnly = isRunningPreview;

  if (steps.length === 0) {
    return <EmptyState text="Lance un run pour voir apparaître la carte des agents." />;
  }

  return (
    <div className="agent-flow-board">
      {steps.map((step, index) => {
        const Icon = step.status === "completed" ? CheckCircle2 : step.status === "running" ? Clock3 : step.status === "failed" ? XCircle : PauseCircle;
        const stepKey = `${step.name}-${index}`;
        const expanded = expandedStepKey === stepKey;

        return (
          <div className="agent-flow-node-wrap" key={`${step.name}-${index}`}>
            <article
              className={`agent-flow-node ${toStepClass(step.status)}`}
              data-running={step.status === "running" ? "true" : "false"}
            >
              <div className="agent-flow-node-head">
                <span>Agent {index + 1}</span>
                <div className="agent-flow-actions">
                  <button
                    className="icon-button"
                    type="button"
                    aria-label={`Voir la logique de ${displayStepName(step.name)}`}
                    onClick={() => setExpandedStepKey(expanded ? null : stepKey)}
                  >
                    <Info size={15} />
                  </button>
                  <Icon size={18} />
                </div>
              </div>
              <strong>{displayStepName(step.name)}</strong>
              <p>{displayStepSummary(step.name, step.message?.trim() || defaultStepMessage(step.name))}</p>
              <div className="agent-flow-node-meta">
                <span className={`status-pill ${toStepClass(step.status)}`}>{formatStepStatus(step.status)}</span>
                <span>{isPreviewOnly ? "calcul..." : formatDuration(step.durationMs)}</span>
              </div>
              <div className={`agent-flow-detail ${expanded ? "open" : ""}`}>
                <span>{step.outputId ? `Sortie: ${step.outputId}` : "Sortie en cours"}</span>
                <div className="agent-detail-stack">
                  <div>
                    <strong>Méthode</strong>
                    <p>{agentLogicDetail(step.name)}</p>
                  </div>
                  <div>
                    <strong>Entrée</strong>
                    <p>{agentInputSummary(step.name, run, researchPacket, draft)}</p>
                  </div>
                  <div>
                    <strong>Sortie</strong>
                    <p>{agentOutputSummary(step.name, researchPacket, factCheckReport, draft, evaluation, step.outputId)}</p>
                  </div>
                </div>
              </div>
            </article>
            {index < steps.length - 1 ? (
              <div
                className="agent-flow-connector"
                data-flow-state={getConnectorState(step.status, steps[index + 1]?.status)}
                aria-hidden="true"
              />
            ) : null}
          </div>
        );
      })}
    </div>
  );
}

function LegendPill({ tone, label }: { tone: "done" | "active" | "queued"; label: string }) {
  return <span className={`status-pill ${tone} legend-pill`}>{label}</span>;
}

function FinalDraftCard({
  draft,
  evaluation
}: {
  draft: NonNullable<DashboardSnapshot["latestDraft"]>;
  evaluation: DashboardSnapshot["latestEvaluation"];
}) {
  return (
    <>
      <div className="draft-head">
        <span>{formatDraftStatus(draft.status)}</span>
        <strong>{draft.title}</strong>
      </div>
      <div className="published-meta">
        <span>Format: {formatLabel(draft.format)}</span>
        <strong>Score: {evaluation?.scoreGlobal ?? "--"}/10</strong>
      </div>
      {draft.warnings[0] ? <div className="revision-note">{draft.warnings.join(" ")}</div> : null}
      {draft.sections.map((section, index) => (
        <div className="draft-section" key={`${section.title}-${index}`}>
          <h3>{section.title || `Section ${index + 1}`}</h3>
          <p>{section.content}</p>
        </div>
      ))}
    </>
  );
}

function RunTopicCard({ run }: { run: NonNullable<DashboardSnapshot["latestRun"]> }) {
  return (
    <article className="prompt-box">
      <span>{formatRunStatus(run.status)}</span>
      <p>{run.topic}</p>
      <p>{run.factCheckEnabled ? "Validation de la source active" : "Validation de la source desactivee"} | cycles max: {run.maxRevisionCycles}</p>
    </article>
  );
}

function ResearchPacketCard({ packet }: { packet: NonNullable<DashboardSnapshot["latestResearchPacket"]> }) {
  const diagnostics = packet.unknowns.filter((unknown) =>
    /bloque le scraping|expire|pas assez de texte|could not be fetched|HTTP/i.test(unknown)
  );

  return (
    <>
      <div className="draft-head">
        <span>Brief du run</span>
        <strong>{packet.topic}</strong>
      </div>
      {diagnostics[0] ? (
        <div className="warning-strip">
          {diagnostics.join(" ")}
        </div>
      ) : null}
      <div className="research-list">
        {packet.facts.slice(0, 5).map((fact, index) => (
          <div className="fact-row" key={`${fact.claim}-${index}`}>
            <div className="fact-score">
              <span>Affirmation</span>
              <strong>{fact.confidence}/10</strong>
            </div>
            <p>{fact.claim}</p>
          </div>
        ))}
      </div>
      {packet.unknowns[0] ? (
        <div className="unknown-box">
          <strong>Incertitudes</strong>
          <p>{packet.unknowns.join(" ")}</p>
        </div>
      ) : null}
    </>
  );
}

function FactCheckCard({ report }: { report: NonNullable<DashboardSnapshot["latestFactCheckReport"]> }) {
  return (
    <>
      <div className={report.approved ? "factcheck-score" : "factcheck-disabled"}>
        <span>Verdict</span>
        <strong>{report.approved ? "approuve" : "bloque"}</strong>
        <p>Score: {report.score}/10</p>
      </div>
      {report.issues.length > 0 ? (
        <div>
          {report.issues.map((issue, index) => (
            <div className="issue-row" key={`${issue.severity}-${index}`}>
              <span>{issue.severity}</span>
              <p>{issue.explanation}</p>
            </div>
          ))}
        </div>
      ) : (
        <EmptyState text="Aucun point de vigilance ne remonte." />
      )}
    </>
  );
}

function EmptyState({ text }: { text: string }) {
  return <p className="empty-state">{text}</p>;
}

function splitTopics(input: string): readonly string[] {
  return input
    .split(",")
    .map((topic) => topic.trim())
    .filter((topic) => topic.length > 0);
}

function toStepClass(status: string): string {
  if (status === "completed") {
    return "done";
  }
  if (status === "running") {
    return "active";
  }
  return "queued";
}

function toEditorialConfigForm(config: EditorialConfigView | null | undefined): EditorialConfigForm {
  if (!config) {
    return initialEditorialConfigForm;
  }

  return {
    name: config.name,
    editorialPrompt: config.editorialPrompt,
    defaultTopics: config.defaultTopics.join(","),
    factCheckEnabled: config.factCheckEnabled,
    maxRevisionCycles: String(config.maxRevisionCycles),
    minimumAcceptanceScore: String(config.minimumAcceptanceScore),
    promptImprovementEnabled: config.promptImprovementEnabled
  };
}

function toPromptStudioForm(prompts: readonly PromptView[] | null | undefined): PromptStudioForm {
  const allPrompts = prompts ?? [];

  return {
    createdBy: "ux_console",
    writer: findLatestPromptContent(allPrompts, "writer"),
    evaluator: findLatestPromptContent(allPrompts, "evaluator"),
    research: findLatestPromptContent(allPrompts, "research"),
    factChecker: findLatestPromptContent(allPrompts, "fact_checker")
  };
}

function findLatestPromptContent(prompts: readonly PromptView[], agentType: string): string {
  const match = prompts
    .filter((prompt) => prompt.agentType === agentType)
    .sort((left, right) => {
      if (left.status === right.status) {
        return right.version - left.version;
      }

      return left.status === "active" ? -1 : 1;
    })[0];

  return match?.content ?? "";
}

function formatLabel(format: string): string {
  switch (format) {
    case "linkedin_post":
      return "post LinkedIn";
    case "facebook_post":
      return "post Facebook";
    case "instagram_caption":
      return "caption Instagram";
    case "x_thread":
      return "thread X";
    case "newsletter_intro":
      return "intro newsletter";
    default:
      return format;
  }
}

function isSocialFormat(format: string): boolean {
  return [
    "linkedin_post",
    "facebook_post",
    "instagram_caption",
    "x_thread",
    "newsletter_intro"
  ].includes(format);
}

function toSocialCopy(draft: NonNullable<DashboardSnapshot["latestDraft"]>): string {
  const title = ensureSocialEmoji(draft.title.trim(), draft.format);
  const body = formatSocialBody(
    draft.sections.map((section) => section.content.trim()).filter(Boolean).join("\n\n"),
    draft.format
  );
  return [title, body].filter(Boolean).join("\n\n");
}

function formatExpectation(format: RewriteLaunchForm["format"]): string {
  switch (format) {
    case "linkedin_post":
      return "Attendu: hook court, paragraphes brefs, angle net, CTA leger, 3 a 5 hashtags en fin.";
    case "facebook_post":
      return "Attendu: ton plus humain, lecture fluide, fin engageante, hashtags legerement utilises ou absents.";
    case "instagram_caption":
      return "Attendu: lignes courtes, rythme plus punchy, CTA final, 5 a 8 hashtags.";
    case "x_thread":
      return "Attendu: copie tres compacte, lignes scannables, logique de thread, peu ou pas de hashtags.";
    case "newsletter_intro":
      return "Attendu: intro editoriale compacte, soignee, sans hashtags.";
    default:
      return "";
  }
}

function objectiveExpectation(objective: RewriteLaunchForm["objectiveKey"]): string {
  switch (objective) {
    case "aida":
      return "Angle choisi : AIDA pour capter l’attention, nourrir l’intérêt, créer le désir et pousser à l’action.";
    case "pas":
      return "Angle choisi : PAS pour exposer un problème, l’intensifier puis amener une solution claire.";
    case "bab":
      return "Angle choisi : BAB pour montrer l’avant, projeter l’après, puis faire le pont entre les deux.";
    case "storytelling":
      return "Angle choisi : storytelling pour rendre le message plus narratif, vivant et mémorable.";
    case "thought_leadership":
      return "Angle choisi: autorite pour poser un point de vue fort, expert et credible.";
    case "social_proof":
      return "Angle choisi: preuve sociale pour rassurer par la preuve, les resultats et la confiance.";
    default:
      return "";
  }
}

function buildObjectivePrompt(form: RewriteLaunchForm): string {
  const formatLabelText = formatLabel(form.format);

  switch (form.objectiveKey) {
    case "aida":
      return `Réécris ce contenu en ${formatLabelText} avec une structure AIDA : hook fort, intérêt clair, désir concret et appel à l'action naturel.`;
    case "pas":
      return `Réécris ce contenu en ${formatLabelText} avec une structure PAS : problème, agitation, solution, dans une voix de marque claire et crédible.`;
    case "bab":
      return `Réécris ce contenu en ${formatLabelText} avec une structure Avant-Apres-Pont : situation actuelle, transformation possible, puis pont vers la solution.`;
    case "storytelling":
      return `Réécris ce contenu en ${formatLabelText} avec un angle storytelling : plus incarné, plus vivant, plus mémorable, sans perdre la clarté marketing.`;
    case "thought_leadership":
      return `Réécris ce contenu en ${formatLabelText} avec un angle leadership d'idee : point de vue fort, expertise claire, ton premium et crédible.`;
    case "social_proof":
      return `Réécris ce contenu en ${formatLabelText} avec un angle preuve sociale : résultats, crédibilité, réassurance et confiance.`;
    default:
      return `Réécris ce contenu en ${formatLabelText} dans une voix de marque plus forte.`;
  }
}

function ensureSocialEmoji(title: string, format: string): string {
  if (containsEmoji(title)) {
    return title;
  }

  const emojiByFormat: Record<string, string> = {
    linkedin_post: "💡",
    facebook_post: "🔥",
    instagram_caption: "✨",
    x_thread: "🧵",
    newsletter_intro: "📩"
  };

  const prefix = emojiByFormat[format];
  return prefix ? `${prefix} ${title}` : title;
}

function formatSocialBody(body: string, format: string): string {
  const normalized = body.replace(/\r\n/g, "\n").trim();
  const separatedHashtags = normalized.replace(/\s+(#\S+)/g, "\n$1");
  const paragraphs = separatedHashtags
    .split(/\n{2,}/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);

  if (paragraphs.length > 1) {
    return paragraphs.join("\n\n");
  }

  const sentences = normalized
    .split(/(?<=[.!?])\s+/)
    .map((sentence) => sentence.trim())
    .filter(Boolean);

  const chunkSize = format === "x_thread" ? 1 : 2;
  const chunked: string[] = [];

  for (let index = 0; index < sentences.length; index += chunkSize) {
    chunked.push(sentences.slice(index, index + chunkSize).join(" "));
  }

  const withHashtagsOnSeparateBlock = chunked
    .join("\n\n")
    .replace(/(\n\n)?((?:#\S+\s*){2,})$/m, (_match, _gap, hashtags) => `\n\n${hashtags.trim()}`);

  return withHashtagsOnSeparateBlock;
}

function containsEmoji(value: string): boolean {
  return /[\u{1F300}-\u{1FAFF}]/u.test(value);
}

function LinkedInIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="currentColor"
        d="M6.94 8.5H3.56V20h3.38V8.5ZM5.25 3a1.97 1.97 0 1 0 0 3.94 1.97 1.97 0 0 0 0-3.94ZM20.44 12.74c0-3.46-1.84-5.07-4.3-5.07-1.98 0-2.87 1.09-3.37 1.85V8.5H9.4c.04.68 0 11.5 0 11.5h3.37v-6.42c0-.34.02-.68.12-.92.27-.68.88-1.38 1.9-1.38 1.34 0 1.88 1.03 1.88 2.54V20H20v-6.87c0-.14.01-.27.01-.39h.43Z"
      />
    </svg>
  );
}

function FacebookIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="currentColor"
        d="M13.5 21v-7h2.35l.35-2.73H13.5V9.53c0-.79.22-1.33 1.36-1.33h1.45V5.76c-.25-.03-1.11-.1-2.1-.1-2.08 0-3.51 1.27-3.51 3.6v2.01H8.35V14h2.35v7h2.8Z"
      />
    </svg>
  );
}

function InstagramIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="currentColor"
        d="M7.75 3h8.5A4.75 4.75 0 0 1 21 7.75v8.5A4.75 4.75 0 0 1 16.25 21h-8.5A4.75 4.75 0 0 1 3 16.25v-8.5A4.75 4.75 0 0 1 7.75 3Zm0 1.8A2.95 2.95 0 0 0 4.8 7.75v8.5a2.95 2.95 0 0 0 2.95 2.95h8.5a2.95 2.95 0 0 0 2.95-2.95v-8.5a2.95 2.95 0 0 0-2.95-2.95h-8.5Zm8.95 1.35a1.1 1.1 0 1 1 0 2.2 1.1 1.1 0 0 1 0-2.2ZM12 7a5 5 0 1 1 0 10 5 5 0 0 1 0-10Zm0 1.8A3.2 3.2 0 1 0 12 15.2 3.2 3.2 0 0 0 12 8.8Z"
      />
    </svg>
  );
}

function XSocialIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="currentColor"
        d="M18.9 3H21l-4.58 5.24L22 21h-4.4l-3.45-4.85L9.9 21H7.8l4.9-5.6L2 3h4.52l3.12 4.4L13.5 3h2.1l-4.95 5.67L18.9 21h-1.8L6.12 4.82h1.83l9.15 12.93L18.9 3Z"
      />
    </svg>
  );
}

function NewsletterIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="currentColor"
        d="M4 5h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Zm0 2v.3l8 5.2 8-5.2V7H4Zm16 10V9.7l-7.46 4.85a1 1 0 0 1-1.08 0L4 9.7V17h16Z"
      />
    </svg>
  );
}

function defaultStepMessage(stepName: string): string {
  switch (stepName) {
    case "Research Agent":
      return "L'agent d'analyse source extrait les points utiles, les signaux cles et les zones d'incertitude.";
    case "Fact-check Agent":
      return "L'agent de validation de la source verifie la qualite des affirmations extraites et les risques d'invention avant redaction.";
    case "Writer Agent cycle 1":
    case "Writer Agent cycle 2":
    case "Writer Agent cycle 3":
      return "L'agent de redaction transforme la matiere source en contenu adapte au format choisi.";
    case "Evaluation Agent cycle 1":
    case "Evaluation Agent cycle 2":
    case "Evaluation Agent cycle 3":
      return "L'agent d'evaluation juge la sortie et decide s'il faut reviser ou valider.";
    default:
      return "Le système transmet le relais à l'étape suivante.";
  }
}

const demoFlowSteps = [
  "Research Agent",
  "Fact-check Agent",
  "Writer Agent cycle 1",
  "Evaluation Agent cycle 1"
] as const;

function buildPreviewSteps(activeIndex: number) {
  return demoFlowSteps.map((name, index) => ({
    name,
    status: index < activeIndex ? "completed" : index === activeIndex ? "running" : "pending",
    durationMs: 0,
    outputId: index < activeIndex ? `preview_${index + 1}` : undefined,
    message: defaultStepMessage(name)
  }));
}

function displayStepName(stepName: string): string {
  if (stepName === "Research Agent") {
    return "Analyse de la source";
  }
  if (stepName === "Fact-check Agent") {
    return "Validation de la source";
  }
  if (stepName.startsWith("Writer Agent")) {
    return stepName.replace("Writer Agent", "Redaction");
  }
  if (stepName.startsWith("Evaluation Agent")) {
    return stepName.replace("Evaluation Agent", "Revue qualite");
  }
  return stepName;
}

function displayStepSummary(stepName: string, message: string): string {
  return message
    .replaceAll("Research Agent", "Analyse de la source")
    .replaceAll("Fact-check Agent", "Validation de la source")
    .replaceAll("Writer Agent", "Redaction")
    .replaceAll("Evaluation Agent", "Revue qualite")
    .replaceAll("Fact-check", "Validation de la source")
    .replaceAll("research", "analyse de la source");
}

function agentLogicDetail(stepName: string): string {
  if (stepName === "Research Agent") {
    return "Lit le post ou le transcript, extrait les idees-cles, les affirmations utiles et les signaux d'incertitude.";
  }
  if (stepName === "Fact-check Agent") {
    return "Valide la qualite des affirmations extraites avant redaction: suffisamment precises, exploitables et sans invention manifeste.";
  }
  if (stepName.startsWith("Writer Agent")) {
    return "Transforme la matiere source en contenu natif au format choisi: hook, rythme, CTA et hashtags adaptes au reseau.";
  }
  if (stepName.startsWith("Evaluation Agent")) {
    return "Juge la qualité finale : fidélité à la source, qualité du format, clarté, ton et niveau de publication.";
  }
  return "Étape système du workflow.";
}

function agentInputSummary(
  stepName: string,
  run: DashboardSnapshot["latestRun"],
  researchPacket: DashboardSnapshot["latestResearchPacket"],
  draft: DashboardSnapshot["latestDraft"]
): string {
  if (stepName === "Research Agent") {
    return `Source de départ : ${run?.topic ?? "source inconnue"}.`;
  }
  if (stepName === "Fact-check Agent") {
    return `Affirmations analysees: ${researchPacket?.facts.length ?? 0}.`;
  }
  if (stepName.startsWith("Writer Agent")) {
    return `Matiere disponible: ${researchPacket?.facts.length ?? 0} affirmations utiles.`;
  }
  if (stepName.startsWith("Evaluation Agent")) {
    return `Brouillon évalué : ${draft?.title ?? "brouillon en cours"}.`;
  }
  return "Entrée système.";
}

function agentOutputSummary(
  stepName: string,
  researchPacket: DashboardSnapshot["latestResearchPacket"],
  factCheckReport: DashboardSnapshot["latestFactCheckReport"],
  draft: DashboardSnapshot["latestDraft"],
  evaluation: DashboardSnapshot["latestEvaluation"],
  outputId?: string
): string {
  if (stepName === "Research Agent") {
    return `Paquet ${outputId ?? ""}: ${researchPacket?.facts.length ?? 0} affirmations, ${researchPacket?.unknowns.length ?? 0} incertitudes.`.trim();
  }
  if (stepName === "Fact-check Agent") {
    return `Rapport ${outputId ?? ""} : ${factCheckReport?.approved ? "approuvé" : "bloqué"}, score ${factCheckReport?.score ?? "--"}/10.`.trim();
  }
  if (stepName.startsWith("Writer Agent")) {
    return `Brouillon ${outputId ?? ""} : ${draft?.title ?? "sortie en cours"}, format ${draft ? formatLabel(draft.format) : "—"}.`.trim();
  }
  if (stepName.startsWith("Evaluation Agent")) {
    return `Évaluation ${outputId ?? ""} : ${evaluation ? formatEvaluationDecision(evaluation.decision) : "en cours"}, score ${evaluation?.scoreGlobal ?? "--"}/10.`.trim();
  }
  return outputId ? `Sortie: ${outputId}` : "Sortie système.";
}

function formatDuration(durationMs: number): string {
  if (durationMs <= 0) {
    return "<0,1 s";
  }

  const seconds = durationMs / 1000;
  if (seconds < 0.1) {
    return "<0,1 s";
  }

  return `${seconds.toFixed(1).replace(".", ",")} s`;
}

function formatStepStatus(status: string): string {
  switch (status) {
    case "completed":
      return "terminé";
    case "running":
      return "en cours";
    case "failed":
      return "bloqué";
    case "skipped":
      return "ignoré";
    default:
      return "en attente";
  }
}

function formatRunStatus(status: string): string {
  switch (status) {
    case "approved":
      return "approuve";
    case "needs_revision":
      return "revision requise";
    case "needs_human_review":
      return "revision humaine requise";
    case "draft":
      return "brouillon";
    case "blocked":
      return "bloque";
    case "completed":
      return "termine";
    case "running":
      return "en cours";
    case "failed":
      return "echoue";
    case "pending":
      return "en attente";
    default:
      return status;
  }
}

function formatDraftStatus(status: string): string {
  switch (status) {
    case "draft":
      return "brouillon";
    case "blocked":
      return "bloque";
    default:
      return status;
  }
}

function formatEvaluationDecision(decision: string): string {
  switch (decision) {
    case "approved":
      return "approuve";
    case "needs_revision":
      return "revision requise";
    case "needs_human_review":
      return "revision humaine requise";
    default:
      return decision;
  }
}

function formatCriteriaLabel(name: string): string {
  switch (name) {
    case "factualAccuracy":
      return "Exactitude factuelle";
    case "sourceCoverage":
      return "Couverture de la source";
    case "promptCompliance":
      return "Respect du brief";
    case "clarity":
      return "Clarte";
    case "toneMatch":
      return "Adequation du ton";
    case "completeness":
      return "Completude";
    default:
      return name;
  }
}

function formatSuggestionAgentType(agentType: string): string {
  switch (agentType) {
    case "writer":
      return "redaction";
    case "evaluator":
      return "evaluation";
    case "research":
      return "analyse";
    case "fact_checker":
      return "validation";
    default:
      return agentType;
  }
}

function formatSuggestionStatus(status: string): string {
  switch (status) {
    case "pending":
      return "en attente";
    case "approved":
      return "approuve";
    case "rejected":
      return "rejete";
    case "applied":
      return "applique";
    default:
      return status;
  }
}

function getConnectorState(currentStatus: string, nextStatus?: string): "idle" | "done" | "active" {
  if (nextStatus === "running") {
    return "active";
  }
  if (currentStatus === "completed") {
    return "done";
  }
  return "idle";
}

