import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { FreeIdentityAiSchema, PremiumDossierAiSchema, type FreeIdentity } from "../schemas";
import { estimateTokenCostUsd } from "./cost";
import { ChapterAiSchema } from "../story/model";
import { NARRATIVE_SYSTEM_PROMPT, STORY_SYSTEM_PROMPT, chapterPrompt, freeIdentityPrompt, premiumDossierPrompt } from "./prompts";
import type { ChapterRequest, NarrativeContext, NarrativeProvider } from "./types";

export class NarrativeRefusalError extends Error {
  constructor(public readonly category: string | null) {
    super("The story engine declined to write this life. Try different details.");
    this.name = "NarrativeRefusalError";
  }
}

/** Models that accept the server-side refusal fallback (Haiku does not). */
const SUPPORTS_SERVER_FALLBACK = /^claude-(fable|mythos|opus-5|sonnet-5-5)/;

/**
 * Claude-backed narrative engine using structured outputs. On models that
 * support it, server-side fallbacks are enabled so a safety-classifier refusal
 * is retried on a fallback model inside the same request.
 */
export class AnthropicNarrativeProvider implements NarrativeProvider {
  readonly name = "anthropic";
  private client: Anthropic;

  constructor(private readonly models: { free: string; premium: string; story: string }) {
    // Credentials resolve from the environment (ANTHROPIC_API_KEY on servers).
    this.client = new Anthropic({ timeout: 120_000, maxRetries: 2 });
  }

  private async run<T>(model: string, effort: "low" | "medium", maxTokens: number, prompt: string, schema: Parameters<typeof betaZodOutputFormat>[0], system = NARRATIVE_SYSTEM_PROMPT) {
    const fallback = SUPPORTS_SERVER_FALLBACK.test(model)
      ? { betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" as const }
      : {};
    const response = await this.client.beta.messages.parse({
      model,
      max_tokens: maxTokens,
      ...fallback,
      system,
      output_config: { effort, format: betaZodOutputFormat(schema) },
      messages: [{ role: "user", content: prompt }],
    });
    if (response.stop_reason === "refusal") {
      throw new NarrativeRefusalError(response.stop_details?.category ?? null);
    }
    if (response.stop_reason === "max_tokens" || !response.parsed_output) {
      throw new Error(`Narrative generation incomplete (stop_reason=${response.stop_reason})`);
    }
    const servedBy = response.model ?? model;
    const inputTokens = response.usage.input_tokens + (response.usage.cache_read_input_tokens ?? 0) + (response.usage.cache_creation_input_tokens ?? 0);
    const outputTokens = response.usage.output_tokens;
    return {
      data: response.parsed_output as T,
      usage: { provider: "anthropic", model: servedBy, inputTokens, outputTokens, costUsd: estimateTokenCostUsd(servedBy, inputTokens, outputTokens) },
    };
  }

  generateFreeIdentity(ctx: NarrativeContext) {
    return this.run(this.models.free, "low", 8000, freeIdentityPrompt(ctx.universe, ctx.profile, ctx.seed), FreeIdentityAiSchema);
  }

  generatePremiumDossier(ctx: NarrativeContext, identity: FreeIdentity) {
    return this.run(this.models.premium, "medium", 16000, premiumDossierPrompt(ctx.universe, ctx.profile, identity), PremiumDossierAiSchema);
  }

  generateChapter(req: ChapterRequest) {
    return this.run(this.models.story, "low", 12000, chapterPrompt(req), ChapterAiSchema, STORY_SYSTEM_PROMPT);
  }
}
