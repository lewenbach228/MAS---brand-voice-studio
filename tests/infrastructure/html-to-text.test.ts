import { describe, expect, it } from "vitest";
import { extractReadableText } from "../../src/infrastructure/web/html-to-text.js";

describe("extractReadableText", () => {
  it("removes scripts and keeps readable content", () => {
    const html = `
      <html>
        <head>
          <title>Test</title>
          <script>window.bad = true;</script>
        </head>
        <body>
          <article>
            <h1>Mercato &amp; Football</h1>
            <p>Transfer confirmed on 2026-04-22.</p>
          </article>
        </body>
      </html>
    `;

    const text = extractReadableText(html);

    expect(text).toContain("Mercato & Football");
    expect(text).toContain("Transfer confirmed on 2026-04-22.");
    expect(text).not.toContain("window.bad = true");
  });
});
