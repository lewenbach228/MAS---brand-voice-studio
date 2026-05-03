import "dotenv/config";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const apiKey = process.env.GEMINI_API_KEY;

if (!apiKey) {
  console.error("Missing GEMINI_API_KEY in environment.");
  process.exit(1);
}

const model = process.env.GEMINI_IMAGE_MODEL || "gemini-2.5-flash-image";
const aspectRatio = process.env.GEMINI_IMAGE_ASPECT_RATIO || "16:9";

const rootDir = process.cwd();
const contentDir = path.join(rootDir, "linkedin-content");
const promptsFile = path.join(contentDir, "assets", "image-prompts.json");
const outputDir = path.join(contentDir, "generated-images");

async function loadPrompts() {
  const raw = await readFile(promptsFile, "utf8");
  return JSON.parse(raw);
}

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
    const textPart = parts.find((part) => part.text)?.text;
    throw new Error(`No image returned by model.${textPart ? ` Model text: ${textPart}` : ""}`);
  }

  return Buffer.from(imagePart.inlineData.data, "base64");
}

async function main() {
  const prompts = await loadPrompts();
  await mkdir(outputDir, { recursive: true });

  for (const [index, item] of prompts.entries()) {
    const slug = item.id || String(index + 1).padStart(2, "0");
    const baseName = path.basename(item.postFile || `post-${slug}.txt`).replace(/\.[^.]+$/i, "");
    const outputPath = path.join(outputDir, `${slug}-${baseName}.png`);
    console.log(`Generating ${path.basename(outputPath)}...`);
    const imageBuffer = await generateImage(item.imagePrompt);
    await writeFile(outputPath, imageBuffer);
  }

  console.log(`Saved ${prompts.length} images to ${path.relative(rootDir, outputDir)}`);
}

await main();
