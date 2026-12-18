import type { FreeIdentity, PremiumDossier, ProfileInput } from "../schemas";
import type { Universe } from "../universes";

export interface GenerationUsage {
  provider: string;
  model: string;
  inputTokens: number;
  outputTokens: number;
  costUsd: number;
}

export interface NarrativeContext {
  universe: Universe;
  profile: ProfileInput;
  /** Varies results between attempts with otherwise identical input. */
  seed: string;
  /** The owner's id (the PostHog distinct id); attributes the LLM call to a person. */
  userId?: string;
}

export interface NarrativeProvider {
  readonly name: string;
  generateFreeIdentity(ctx: NarrativeContext): Promise<{ data: unknown; usage: GenerationUsage }>;
  generatePremiumDossier(ctx: NarrativeContext, identity: FreeIdentity): Promise<{ data: unknown; usage: GenerationUsage }>;
}

export type { FreeIdentity, PremiumDossier };
