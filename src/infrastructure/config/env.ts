import "dotenv/config";
import { z } from "zod";

const envSchema = z.object({
  APP_ENV: z.enum(["development", "test", "production"]).default("development"),
  APP_URL: z.url().default("http://localhost:3000"),
  LOG_LEVEL: z.enum(["fatal", "error", "warn", "info", "debug", "trace", "silent"]).default("info"),

  DATABASE_URL: z.string().optional(),

  GEMINI_API_KEY: z.string().optional(),
  GEMINI_MODEL_WRITER: z.string().default("gemini-2.5-flash"),
  GEMINI_MODEL_EVALUATOR: z.string().default("gemini-2.5-flash"),
  GEMINI_MODEL_RESEARCH: z.string().default("gemini-2.5-flash"),
  EDITORIAL_TOPICS: z.string().default("football,statistics"),
  SCRAPER_USER_AGENT: z.string().default("UltrafansBot/0.1"),
  SCRAPER_TIMEOUT_MS: z.coerce.number().int().positive().default(15000),
  SCRAPER_MAX_CONTENT_CHARS: z.coerce.number().int().positive().default(12000),

  MAX_REVISION_CYCLES: z.coerce.number().int().min(1).max(10).default(3),
  MIN_ACCEPTANCE_SCORE: z.coerce.number().min(0).max(10).default(8)
});

export type Env = z.infer<typeof envSchema>;

export const env = envSchema.parse(process.env);
