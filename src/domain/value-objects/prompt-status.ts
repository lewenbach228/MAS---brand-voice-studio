export const promptStatuses = ["draft", "active", "archived"] as const;

export type PromptStatus = (typeof promptStatuses)[number];
