import type { WriterOutput, WriterPort, WriterRequest } from "../../src/application/ports/writer.port.js";

export class FakeWriterPort implements WriterPort {
  async write(request: WriterRequest): Promise<WriterOutput> {
    const packet = request.researchPacket.toJSON();
    const factCheck = request.factCheckReport?.toJSON();
    const sourceUrls = Array.from(new Set(packet.facts.flatMap((fact) => fact.sourceUrls)));
    const warnings = [
      ...packet.unknowns.map((unknown) => `Unknown: ${unknown}`),
      ...(factCheck?.issues.map((issue) => `${issue.severity}: ${issue.explanation}`) ?? [])
    ];

    if (request.format === "newsletter_intro") {
      return {
        title: `Newsletter: ${packet.topic}`,
        sections: [
          {
            title: "Ouverture",
            content: buildSummary(packet.facts)
          },
          {
            title: "Points a surveiller",
            content: warnings.length > 0 ? warnings.join(" ") : "Aucun point bloquant identifie dans les donnees disponibles."
          },
          {
            title: "Sources",
            content: sourceUrls.join(" ")
          }
        ],
        warnings
      };
    }

    if (request.format === "x_thread") {
      return {
        title: `Thread: ${packet.topic}`,
        sections: [
          {
            title: "Hook",
            content: buildSummary(packet.facts)
          },
          {
            title: "Confiance",
            content: buildConfidenceLine(packet.facts, factCheck?.score)
          }
        ],
        warnings
      };
    }

    return {
      title: packet.topic,
      sections: [
        {
          title: request.format === "linkedin_post" ? "Post" : request.format === "facebook_post" ? "Publication" : "Caption",
          content: buildSummary(packet.facts)
        },
        {
          title: "Niveau de confiance",
          content: buildConfidenceLine(packet.facts, factCheck?.score)
        },
        {
          title: "Ce qui reste incertain",
          content:
            packet.unknowns.length > 0
              ? packet.unknowns.join(" ")
              : "Les sources disponibles ne signalent pas d'incertitude majeure."
        },
        {
          title: "Sources utilisees",
          content: sourceUrls.join(" ")
        }
      ],
      warnings
    };
  }
}

function buildSummary(facts: readonly { claim: string }[]): string {
  if (facts.length === 0) {
    return "Aucun fait exploitable n'a ete collecte pour ce sujet.";
  }

  return facts.map((fact) => fact.claim).join(" ");
}

function buildConfidenceLine(facts: readonly { confidence: number }[], factCheckScore?: number): string {
  const averageConfidence =
    facts.length > 0 ? facts.reduce((sum, fact) => sum + fact.confidence, 0) / facts.length : 0;
  const confidenceText = `Confiance moyenne des faits: ${Math.round(averageConfidence * 100)}%.`;

  if (factCheckScore === undefined) {
    return `${confidenceText} Aucun rapport fact-check n'a ete fourni.`;
  }

  return `${confidenceText} Score fact-check: ${factCheckScore}/10.`;
}
