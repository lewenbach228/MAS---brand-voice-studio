import type { PromptVersion } from "../../domain/entities/prompt-version.js";
import type { Clock } from "../../shared/time/clock.js";
import type { PromptRepository } from "../ports/prompt.repository.js";

export class PromptVersionNotFoundError extends Error {
  constructor(id: string) {
    super(`Prompt version not found: ${id}`);
  }
}

export class ActivatePromptVersionUseCase {
  constructor(
    private readonly prompts: PromptRepository,
    private readonly clock: Clock
  ) {}

  async execute(promptVersionId: string): Promise<PromptVersion> {
    const prompt = await this.prompts.findById(promptVersionId);

    if (!prompt) {
      throw new PromptVersionNotFoundError(promptVersionId);
    }

    await this.prompts.archiveActiveByAgentType(prompt.agentType);

    const activated = prompt.activate(this.clock.now());
    await this.prompts.save(activated);

    return activated;
  }
}
