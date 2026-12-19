import { config } from "../env";
import { AnthropicNarrativeProvider } from "./anthropic";
import { MockNarrativeProvider } from "./mock";
import type { NarrativeProvider } from "./types";

export type Tier = "free" | "premium" | "story";

const cache: Partial<Record<Tier, NarrativeProvider>> = {};
let override: NarrativeProvider | undefined;

/** Returns the narrative engine configured for a tier (free identity or premium dossier). */
export function getNarrativeProvider(tier: Tier): NarrativeProvider {
  if (override) return override;
  const existing = cache[tier];
  if (existing) return existing;
  const kind = tier === "free" ? config.aiProviderFree() : config.aiProviderPremium();
  const provider = kind === "anthropic"
    ? new AnthropicNarrativeProvider({ free: config.anthropicModelFree(), premium: config.anthropicModelPremium(), story: config.anthropicModelStory() })
    : new MockNarrativeProvider();
  cache[tier] = provider;
  return provider;
}

/** Test hook: forces one provider for every tier (undefined restores configuration). */
export function setNarrativeProvider(p: NarrativeProvider | undefined) {
  override = p;
  delete cache.free;
  delete cache.premium;
  delete cache.story;
}
export type { NarrativeProvider };
