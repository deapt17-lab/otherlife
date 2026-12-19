import type { FreeIdentity, PremiumDossier, ProfileInput } from "../schemas";
import type { Universe } from "../universes";
import type { Bond } from "../story/model";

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
}

/** Everything the engine needs to resolve a choice and write the next chapter (or the ending). */
export interface ChapterRequest {
  universe: Universe;
  identity: FreeIdentity;
  dossier: PremiumDossier | null;
  /** The chapter to write next, or (when final) the last chapter being resolved. */
  chapter: number;
  totalChapters: number;
  stage: string;
  stats: { key: string; label: string; description: string; value: number }[];
  bonds: Bond[];
  /** Earlier, already-resolved chapters. */
  history: { chapter: number; title: string; age: number; recap: string }[];
  /** The chapter whose choice is being resolved (null when writing chapter one). */
  current: { chapter: number; title: string; age: number; text: string } | null;
  choice: { text: string; custom: boolean } | null;
  /** True when resolving the final chapter: write the ending instead of a new chapter. */
  final: boolean;
  seed: string;
}

export interface NarrativeProvider {
  readonly name: string;
  generateFreeIdentity(ctx: NarrativeContext): Promise<{ data: unknown; usage: GenerationUsage }>;
  generatePremiumDossier(ctx: NarrativeContext, identity: FreeIdentity): Promise<{ data: unknown; usage: GenerationUsage }>;
  generateChapter(req: ChapterRequest): Promise<{ data: unknown; usage: GenerationUsage }>;
}

export type { FreeIdentity, PremiumDossier };
