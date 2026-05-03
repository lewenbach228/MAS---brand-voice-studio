import pino from "pino";
import type { Env } from "../config/env.js";

export function createLogger(env: Pick<Env, "APP_ENV" | "LOG_LEVEL">) {
  return pino({
    level: env.LOG_LEVEL,
    base: {
      service: "ultrafans",
      env: env.APP_ENV
    }
  });
}
