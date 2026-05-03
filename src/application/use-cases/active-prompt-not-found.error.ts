export class ActivePromptNotFoundError extends Error {
  constructor(agentType: string) {
    super(`Active prompt not found for agent type: ${agentType}`);
  }
}
