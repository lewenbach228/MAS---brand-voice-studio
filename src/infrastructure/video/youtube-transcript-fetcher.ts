import { fetchTranscript } from "youtube-transcript";

export type YoutubeTranscriptResult = {
  readonly text: string;
};

export class YoutubeTranscriptFetcher {
  async fetch(videoUrl: string): Promise<YoutubeTranscriptResult | null> {
    try {
      const segments = await fetchTranscript(videoUrl);
      const text = segments
        .map((segment) => segment.text.trim())
        .filter((segment) => segment.length > 0)
        .join(" ")
        .replace(/\s+/g, " ")
        .trim();

      if (text.length === 0) {
        return null;
      }

      return { text };
    } catch {
      return null;
    }
  }
}
