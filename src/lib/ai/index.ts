import { config } from "../env";
import { AnthropicNarrativeProvider } from "./anthropic";
import { MockNarrativeProvider } from "./mock";
import type { NarrativeProvider } from "./types";

let cached: NarrativeProvider | undefined;

export function getNarrativeProvider(): NarrativeProvider {
  if (cached) return cached;
  cached = config.aiProvider() === "anthropic"
    ? new AnthropicNarrativeProvider({ free: config.anthropicModelFree(), premium: config.anthropicModelPremium() })
    : new MockNarrativeProvider();
  return cached;
}

export function setNarrativeProvider(p: NarrativeProvider | undefined) { cached = p; }
export type { NarrativeProvider };
