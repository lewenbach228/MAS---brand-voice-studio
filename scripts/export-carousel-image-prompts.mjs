import { readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const rootDir = process.cwd();
const carouselRoot = path.join(rootDir, "linkedin-carousel");

const entries = await readdir(carouselRoot, { withFileTypes: true });
const carouselDirs = entries.filter((entry) => entry.isDirectory()).map((entry) => entry.name).sort();

for (const dir of carouselDirs) {
  const briefsFile = path.join(carouselRoot, dir, "image-briefs.json");
  const outputFile = path.join(carouselRoot, dir, "image-prompts.json");
  const raw = await readFile(briefsFile, "utf8");
  const briefs = JSON.parse(raw);
  await writeFile(outputFile, `${JSON.stringify(briefs, null, 2)}\n`, "utf8");
  console.log(`Exported ${briefs.length} carousel prompts to ${path.relative(rootDir, outputFile)}`);
}
