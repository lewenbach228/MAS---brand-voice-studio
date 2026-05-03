import type { Source } from "../../domain/entities/source.js";
import { extractReadableText } from "./html-to-text.js";

export type SourcePageSnapshot = {
  readonly finalUrl: string;
  readonly contentType: string;
  readonly fetchedAt: Date;
  readonly text: string;
};

export type SourceFetchFailure = {
  readonly url: string;
  readonly reason:
    | "http_error"
    | "too_short"
    | "network_error"
    | "timeout"
    | "unsupported_content";
  readonly statusCode?: number;
  readonly message: string;
};

export class SourcePageFetcher {
  private lastFailure: SourceFetchFailure | null = null;

  constructor(
    private readonly userAgent: string,
    private readonly timeoutMs: number,
    private readonly maxContentChars: number
  ) {}

  async fetch(source: Source): Promise<SourcePageSnapshot | null> {
    return this.fetchUrl(source.url);
  }

  async fetchUrl(url: string): Promise<SourcePageSnapshot | null> {
    this.lastFailure = null;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), this.timeoutMs);

    try {
      const response = await fetch(url, {
        redirect: "follow",
        signal: controller.signal,
        headers: {
          "user-agent": this.userAgent,
          accept: "text/html,application/xhtml+xml,application/json;q=0.9,text/plain;q=0.8,*/*;q=0.5"
        }
      });

      if (!response.ok) {
        this.lastFailure = {
          url,
          reason: "http_error",
          statusCode: response.status,
          message: `Source returned HTTP ${response.status}.`
        };
        return null;
      }

      const contentType = response.headers.get("content-type") ?? "application/octet-stream";
      if (!/html|json|text/i.test(contentType)) {
        this.lastFailure = {
          url: response.url || url,
          reason: "unsupported_content",
          message: `Unsupported content type: ${contentType}.`
        };
        return null;
      }

      const raw = await response.text();
      const text = normalizeBody(raw, contentType).slice(0, this.maxContentChars).trim();

      if (text.length < 200) {
        this.lastFailure = {
          url: response.url || url,
          reason: "too_short",
          message: "Fetched page text is too short to extract reliable claims."
        };
        return null;
      }

      return {
        finalUrl: response.url || url,
        contentType,
        fetchedAt: new Date(),
        text
      };
    } catch {
      this.lastFailure = {
        url,
        reason: controller.signal.aborted ? "timeout" : "network_error",
        message: controller.signal.aborted ? "Fetch timed out." : "Network error while fetching source page."
      };
      return null;
    } finally {
      clearTimeout(timeout);
    }
  }

  getLastFailure(): SourceFetchFailure | null {
    return this.lastFailure;
  }
}

function normalizeBody(raw: string, contentType: string): string {
  if (contentType.includes("application/json") || looksLikeJson(raw)) {
    try {
      return JSON.stringify(JSON.parse(raw), null, 2);
    } catch {
      return raw;
    }
  }

  return extractReadableText(raw);
}

function looksLikeJson(raw: string): boolean {
  const value = raw.trim();
  return value.startsWith("{") || value.startsWith("[");
}
