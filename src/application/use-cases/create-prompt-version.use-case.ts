import { PromptVersion, type AgentType } from "../../domain/entities/prompt-version.js";
import { createId } from "../../shared/ids/create-id.js";
import type { Clock } from "../../shared/time/clock.js";
import type { PromptRepository } from "../ports/prompt.repository.js";

export type CreatePromptVersionInput = {
  readonly agentType: AgentType;
  readonly content: string;
  readonly createdBy: string;
};

export class CreatePromptVersionUseCase {
  constructor(
    private readonly prompts: PromptRepository,
    private readonly clock: Clock
  ) {}

  async execute(input: CreatePromptVersionInput): Promise<PromptVersion> {
    const latest = await this.prompts.findLatestByAgentType(input.agentType);
    const version = latest ? latest.toJSON().version + 1 : 1;

    const prompt = PromptVersion.create({
      id: createId("prompt"),
      agentType: input.agentType,
      version,
      content: input.content,
      status: "draft",
      createdBy: input.createdBy,
      createdAt: this.clock.now()
    });

    await this.prompts.save(prompt);

    return prompt;
  }
}
