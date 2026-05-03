import { describe, expect, it } from "vitest";
import { ActivatePromptVersionUseCase } from "../../src/application/use-cases/activate-prompt-version.use-case.js";
import { CreatePromptVersionUseCase } from "../../src/application/use-cases/create-prompt-version.use-case.js";
import type { Clock } from "../../src/shared/time/clock.js";
import { InMemoryPromptRepository } from "./in-memory-prompt.repository.js";

const fixedClock: Clock = {
  now: () => new Date("2026-04-16T00:00:00.000Z")
};

describe("prompt version use cases", () => {
  it("creates incrementing draft prompt versions by agent type", async () => {
    const repository = new InMemoryPromptRepository();
    const useCase = new CreatePromptVersionUseCase(repository, fixedClock);

    const first = await useCase.execute({
      agentType: "writer",
      content: "Write a sourced article.",
      createdBy: "user_1"
    });

    const second = await useCase.execute({
      agentType: "writer",
      content: "Write a concise sourced article.",
      createdBy: "user_1"
    });

    expect(first.toJSON().version).toBe(1);
    expect(second.toJSON().version).toBe(2);
    expect(second.status).toBe("draft");
  });

  it("activates one prompt per agent type and archives the previous active prompt", async () => {
    const repository = new InMemoryPromptRepository();
    const createPrompt = new CreatePromptVersionUseCase(repository, fixedClock);
    const activatePrompt = new ActivatePromptVersionUseCase(repository, fixedClock);

    const first = await createPrompt.execute({
      agentType: "writer",
      content: "Write a sourced article.",
      createdBy: "user_1"
    });

    const second = await createPrompt.execute({
      agentType: "writer",
      content: "Write a concise sourced article.",
      createdBy: "user_1"
    });

    await activatePrompt.execute(first.id);
    await activatePrompt.execute(second.id);

    const archivedFirst = await repository.findById(first.id);
    const active = await repository.findActiveByAgentType("writer");

    expect(archivedFirst?.status).toBe("archived");
    expect(active?.id).toBe(second.id);
    expect(active?.status).toBe("active");
  });
});
