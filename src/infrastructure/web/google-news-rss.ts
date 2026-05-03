export type GoogleNewsRssItem = {
  readonly title: string;
  readonly articleUrl: string;
  readonly publisherName: string;
  readonly publisherUrl: string;
  readonly publishedAt?: Date;
  readonly snippet: string;
};

export class GoogleNewsRssClient {
  constructor(
    private readonly userAgent: string,
    private readonly timeoutMs: number
  ) {}

  async search(query: string, language = "en"): Promise<readonly GoogleNewsRssItem[]> {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), this.timeoutMs);

    try {
      const response = await fetch(buildFeedUrl(query, language), {
        signal: controller.signal,
        headers: {
          "user-agent": this.userAgent,
          accept: "application/rss+xml,application/xml,text/xml"
        }
      });

      if (!response.ok) {
        return [];
      }

      const xml = await response.text();
      return parseFeed(xml);
    } catch {
      return [];
    } finally {
      clearTimeout(timeout);
    }
  }
}

function buildFeedUrl(query: string, language: string): string {
  const url = new URL("https://news.google.com/rss/search");
  url.searchParams.set("q", query);

  if (language === "fr") {
    url.searchParams.set("hl", "fr");
    url.searchParams.set("gl", "FR");
    url.searchParams.set("ceid", "FR:fr");
  } else {
    url.searchParams.set("hl", "en-US");
    url.searchParams.set("gl", "US");
    url.searchParams.set("ceid", "US:en");
  }

  return url.toString();
}

function parseFeed(xml: string): readonly GoogleNewsRssItem[] {
  const items: GoogleNewsRssItem[] = [];
  const matches = xml.match(/<item>[\s\S]*?<\/item>/g) ?? [];

  for (const rawItem of matches) {
    const title = readTag(rawItem, "title");
    const articleUrl = readTag(rawItem, "link");
    const publisherName = readSourceText(rawItem);
    const publisherUrl = readSourceUrl(rawItem);
    const pubDate = readTag(rawItem, "pubDate");
    const description = readTag(rawItem, "description");

    if (!title || !articleUrl || !publisherName || !publisherUrl) {
      continue;
    }

    items.push({
      title: decodeHtml(stripTags(title)),
      articleUrl: decodeHtml(articleUrl),
      publisherName: decodeHtml(stripTags(publisherName)),
      publisherUrl: decodeHtml(publisherUrl),
      publishedAt: pubDate ? new Date(pubDate) : undefined,
      snippet: extractSnippet(description)
    });
  }

  return items;
}

function readTag(rawItem: string, tag: string): string {
  const match = rawItem.match(new RegExp(`<${tag}>([\\s\\S]*?)<\\/${tag}>`, "i"));
  return match?.[1]?.trim() ?? "";
}

function readSourceUrl(rawItem: string): string {
  const match = rawItem.match(/<source[^>]+url="([^"]+)"/i);
  return match?.[1]?.trim() ?? "";
}

function readSourceText(rawItem: string): string {
  const match = rawItem.match(/<source[^>]*>([\s\S]*?)<\/source>/i);
  return match?.[1]?.trim() ?? "";
}

function extractSnippet(description: string): string {
  return decodeHtml(stripTags(description))
    .replace(/\s+/g, " ")
    .trim();
}

function stripTags(value: string): string {
  return value.replace(/<[^>]+>/g, " ");
}

function decodeHtml(value: string): string {
  return value
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&nbsp;/gi, " ")
    .replace(/&#(\d+);/g, (_, code: string) => String.fromCharCode(Number(code)))
    .replace(/&#x([0-9a-f]+);/gi, (_, code: string) => String.fromCharCode(parseInt(code, 16)));
}
