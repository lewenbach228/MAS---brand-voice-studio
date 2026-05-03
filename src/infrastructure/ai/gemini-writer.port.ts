import type { WriterOutput, WriterPort, WriterRequest } from "../../application/ports/writer.port.js";
import { GeminiClient } from "./gemini-client.js";

type GeminiWriterResponse = {
  readonly title: string;
  readonly sections: readonly {
    readonly title: string;
    readonly content: string;
  }[];
  readonly warnings: readonly string[];
};

export class GeminiWriterPort implements WriterPort {
  constructor(
    private readonly client: GeminiClient,
    private readonly model: string
  ) {}

  async write(request: WriterRequest): Promise<WriterOutput> {
    const researchPacket = request.researchPacket.toJSON();
    const factCheck = request.factCheckReport?.toJSON();
    const prompt = buildPrompt(request);
    const output = await this.client.generateJson<GeminiWriterResponse>({
      model: this.model,
      prompt,
      temperature: 0.4,
      schema: {
        type: "object",
        properties: {
          title: { type: "string" },
          sections: {
            type: "array",
            items: {
              type: "object",
              properties: {
                title: { type: "string" },
                content: { type: "string" }
              },
              required: ["title", "content"]
            }
          },
          warnings: {
            type: "array",
            items: { type: "string" }
          }
        },
        required: ["title", "sections", "warnings"]
      }
    });

    return {
      title: output.title.trim() || researchPacket.topic,
      sections: output.sections.map((section) => ({
        title: section.title.trim(),
        content: section.content.trim()
      })),
      warnings: unique([
        ...output.warnings.map((warning) => warning.trim()).filter(Boolean),
        ...(factCheck?.issues.map((issue) => issue.explanation) ?? [])
      ])
    };
  }
}

function buildPrompt(request: WriterRequest): string {
  const packet = request.researchPacket.toJSON();
  const factCheck = request.factCheckReport?.toJSON();
  const formatInstructions = buildFormatInstructions(request.format);

  return [
    "You are the Writer Agent for an editorial rewriting workflow.",
    `Requested format: ${request.format}.`,
    "Write in French.",
    "Use only the facts provided in the research packet.",
    "Do not invent names, dates, figures, events, or quotes.",
    "If information is uncertain, state it explicitly.",
    "Return strict JSON only.",
    "",
    "Writer prompt version:",
    request.prompt.content,
    "",
    "Research packet:",
    JSON.stringify(packet, null, 2),
    "",
    "Fact-check report:",
    JSON.stringify(factCheck ?? null, null, 2),
    "",
    "Output requirements:",
    "- Keep the title concise.",
    "- Include sections appropriate for the requested format.",
    "- Warnings must contain short strings describing unresolved risks or uncertainties."
    ,
    formatInstructions
  ].join("\n");
}

function unique(values: readonly string[]): readonly string[] {
  return Array.from(new Set(values));
}

function buildFormatInstructions(format: WriterRequest["format"]): string {
  switch (format) {
    case "linkedin_post":
      return [
        "- This must read like a real LinkedIn post, ready to copy-paste.",
        "- Use exactly 1 section.",
        "- Do not write section headings inside the content.",
        "- The title must be a short opening hook, not an article headline.",
        "- The hook should be punchy, 1 line, and create curiosity or tension.",
        "- The section content must be the full LinkedIn post body with short paragraphs and natural line breaks.",
        "- Insert clear blank lines between paragraphs so the post is easy to scan once pasted.",
        "- Structure the body like a native LinkedIn post: hook, insight, example or consequence, closing thought, light CTA.",
        "- Use 1 to 3 tasteful emojis maximum when they improve readability or emphasis.",
        "- End with 3 to 5 relevant hashtags on a final separate block.",
        "- Do not write labels like 'Introduction', 'Conclusion', or 'Section'.",
        "- Avoid sounding like a blog post or article summary."
      ].join("\n");
    case "facebook_post":
      return [
        "- This must read like a real Facebook post, ready to copy-paste.",
        "- Use exactly 1 section.",
        "- The title must be a short hook.",
        "- The hook should feel immediate and human, not corporate.",
        "- The section content must contain the full post body with a direct and human tone.",
        "- Insert blank lines between key beats so the post does not look like a wall of text.",
        "- Keep the flow conversational, emotional, and easy to read.",
        "- Use 1 to 2 emojis maximum when they feel natural.",
        "- Add a simple engagement question or invitation near the end when relevant.",
        "- End with 0 to 3 light hashtags only if they feel natural."
      ].join("\n");
    case "instagram_caption":
      return [
        "- This must read like a real Instagram caption, ready to copy-paste.",
        "- Use exactly 1 section.",
        "- The title must be a short hook.",
        "- The hook should be visually punchy and immediate.",
        "- The section content must be the full caption body with short punchy lines.",
        "- Use compact line breaks and high-energy phrasing.",
        "- Use 2 to 4 emojis naturally across the caption.",
        "- End with a CTA or audience prompt.",
        "- End with 5 to 8 relevant hashtags."
      ].join("\n");
    case "x_thread":
      return [
        "- This must read like a real X thread opening block, ready to copy-paste.",
        "- Use exactly 1 section.",
        "- The title must be the opening hook.",
        "- The title must be sharp and high-tension.",
        "- The section content must contain the thread copy as short lines or numbered points.",
        "- Keep every line tight and scannable.",
        "- Use at most 1 emoji if it makes the hook stronger.",
        "- End with a final line that invites reading or reaction.",
        "- Do not add hashtags unless truly useful; maximum 2."
      ].join("\n");
    case "newsletter_intro":
      return [
        "- This must read like a real newsletter intro, ready to paste into an email.",
        "- Use exactly 1 section.",
        "- The title must be the opening hook or subject-style line.",
        "- The section content must contain the intro copy only, not a full article.",
        "- Keep it polished, compact, and editorial.",
        "- Use no emoji unless the tone explicitly calls for it.",
        "- Open with a strong framing sentence, then explain why it matters, then close with a soft transition.",
        "- Do not add hashtags."
      ].join("\n");
    default:
      return "- Adapt the structure to the requested format.";
  }
}
