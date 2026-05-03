import "dotenv/config";
import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const apiKey = process.env.GEMINI_API_KEY;

if (!apiKey) {
  console.error("Missing GEMINI_API_KEY in environment.");
  process.exit(1);
}

const model = process.env.GEMINI_IMAGE_MODEL || "gemini-2.5-flash-image";
const aspectRatio = process.env.GEMINI_CAROUSEL_ASPECT_RATIO || "4:5";
const rootDir = process.cwd();
const carouselRoot = path.join(rootDir, "linkedin-carousel");

async function generateImage(prompt) {
  const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-goog-api-key": apiKey
    },
    body: JSON.stringify({
      contents: [
        {
          parts: [{ text: prompt }]
        }
      ],
      generationConfig: {
        imageConfig: {
          aspectRatio
        }
      }
    })
  });

  if (!response.ok) {
    const details = await response.text();
    throw new Error(`Gemini image request failed with ${response.status}: ${details}`);
  }

  const payload = await response.json();
  const parts = payload.candidates?.[0]?.content?.parts ?? [];
  const imagePart = parts.find((part) => part.inlineData?.data);

  if (!imagePart?.inlineData?.data) {
    throw new Error("No image returned by model.");
  }

  return Buffer.from(imagePart.inlineData.data, "base64");
}

const entries = await readdir(carouselRoot, { withFileTypes: true });
const carouselDirs = entries.filter((entry) => entry.isDirectory()).map((entry) => entry.name).sort();

for (const dir of carouselDirs) {
  const promptsFile = path.join(carouselRoot, dir, "image-prompts.json");
  const outputDir = path.join(carouselRoot, dir, "generated-images");
  const raw = await readFile(promptsFile, "utf8");
  const prompts = JSON.parse(raw);

  await mkdir(outputDir, { recursive: true });

  for (const item of prompts) {
    const fileName = `${String(item.slide).padStart(2, "0")}.png`;
    const outputPath = path.join(outputDir, fileName);
    console.log(`Generating ${path.relative(rootDir, outputPath)}...`);
    const imageBuffer = await generateImage(item.imagePrompt);
    await writeFile(outputPath, imageBuffer);
  }
}
