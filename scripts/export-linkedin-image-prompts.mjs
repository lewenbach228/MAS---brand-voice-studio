import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const rootDir = process.cwd();
const contentDir = path.join(rootDir, "linkedin-content");
const briefsFile = path.join(contentDir, "assets", "image-briefs.json");
const outputFile = path.join(contentDir, "assets", "image-prompts.json");

const raw = await readFile(briefsFile, "utf8");
const briefs = JSON.parse(raw);

const items = briefs.map((brief) => ({
  id: brief.id,
  postFile: brief.postFile,
  title: brief.title,
  format: brief.format,
  imageDescription: brief.imageDescription,
  imagePrompt: brief.imagePrompt
}));

await writeFile(outputFile, `${JSON.stringify(items, null, 2)}\n`, "utf8");

console.log(`Exported ${items.length} image prompts to ${path.relative(rootDir, outputFile)}`);
