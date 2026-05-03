type GeminiJsonSchema = Record<string, unknown>;

type GenerateJsonInput = {
  readonly model: string;
  readonly prompt: string;
  readonly schema: GeminiJsonSchema;
  readonly temperature?: number;
};

type GeminiResponse = {
  readonly candidates?: readonly {
    readonly content?: {
      readonly parts?: readonly {
        readonly text?: string;
      }[];
    };
  }[];
  readonly promptFeedback?: {
    readonly blockReason?: string;
  };
};

export class GeminiClient {
  private readonly endpoint = "https://generativelanguage.googleapis.com/v1beta/models";

  constructor(private readonly apiKey: string) {}

  async generateJson<T>(input: GenerateJsonInput): Promise<T> {
    const response = await fetch(`${this.endpoint}/${input.model}:generateContent`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-goog-api-key": this.apiKey
      },
      body: JSON.stringify({
        contents: [
          {
            parts: [{ text: input.prompt }]
          }
        ],
        generationConfig: {
          temperature: input.temperature ?? 0.2,
          responseMimeType: "application/json",
          responseSchema: input.schema
        }
      })
    });

    if (!response.ok) {
      const details = await response.text();
      throw new Error(`Gemini request failed with ${response.status}: ${details}`);
    }

    const payload = (await response.json()) as GeminiResponse;
    const text = payload.candidates?.[0]?.content?.parts?.[0]?.text;

    if (!text) {
      throw new Error(`Gemini returned no content${payload.promptFeedback?.blockReason ? ` (${payload.promptFeedback.blockReason})` : ""}.`);
    }

    return JSON.parse(text) as T;
  }
}
