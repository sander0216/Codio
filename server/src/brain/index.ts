import { buildSystemPrompt } from "../context.js";
import type { DjResponse } from "../types.js";
import { askClaudeCLI } from "./claude.js";
import { askMock } from "./mock.js";
import { askOpenAI } from "./openai.js";

export type BrainProvider = "mock" | "openai" | "claude";

export function getBrainProvider(): BrainProvider {
  const p = (process.env.BRAIN_PROVIDER ?? "mock").toLowerCase();
  if (p === "openai" || p === "claude") return p;
  return "mock";
}

export async function askBrain(userMessage: string): Promise<DjResponse> {
  const provider = getBrainProvider();
  const system = buildSystemPrompt();

  switch (provider) {
    case "openai":
      return askOpenAI(system, userMessage);
    case "claude":
      return askClaudeCLI(system, userMessage);
    default:
      return askMock(userMessage);
  }
}
