import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { FreeIdentityAiSchema, PremiumDossierAiSchema, type FreeIdentity } from "../schemas";
import { captureAiGeneration } from "../posthog-server";
import { estimateTokenCostUsd } from "./cost";
import { NARRATIVE_SYSTEM_PROMPT, freeIdentityPrompt, premiumDossierPrompt } from "./prompts";
import type { NarrativeContext, NarrativeProvider } from "./types";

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

  constructor(private readonly models: { free: string; premium: string }) {
    // Credentials resolve from the environment (ANTHROPIC_API_KEY on servers).
    this.client = new Anthropic({ timeout: 120_000, maxRetries: 2 });
  }

  private async run<T>(model: string, effort: "low" | "medium", maxTokens: number, prompt: string, schema: Parameters<typeof betaZodOutputFormat>[0], spanName: string, userId?: string) {
    const fallback = SUPPORTS_SERVER_FALLBACK.test(model)
      ? { betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" as const }
      : {};
    // One generation per call is one trace; the generation is a one-shot, so there is no session id.
    const traceId = crypto.randomUUID();
    const started = Date.now();
    let response;
    try {
      response = await this.client.beta.messages.parse({
        model,
        max_tokens: maxTokens,
        ...fallback,
        system: NARRATIVE_SYSTEM_PROMPT,
        output_config: { effort, format: betaZodOutputFormat(schema) },
        messages: [{ role: "user", content: prompt }],
      });
    } catch (e) {
      await captureAiGeneration({
        distinctId: userId, traceId, sessionId: null, spanName, model, provider: "anthropic", inputTokens: 0, outputTokens: 0,
        latency: (Date.now() - started) / 1000, maxTokens, isError: true, errorName: e instanceof Error ? e.name : "Error",
      });
      throw e;
    }
    await captureAiGeneration({
      distinctId: userId, traceId, sessionId: null, spanName, model: response.model ?? model, provider: "anthropic",
      inputTokens: response.usage.input_tokens, outputTokens: response.usage.output_tokens,
      cacheReadInputTokens: response.usage.cache_read_input_tokens ?? undefined,
      cacheCreationInputTokens: response.usage.cache_creation_input_tokens ?? undefined,
      latency: (Date.now() - started) / 1000, maxTokens, stopReason: response.stop_reason,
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
    return this.run(this.models.free, "low", 8000, freeIdentityPrompt(ctx.universe, ctx.profile, ctx.seed), FreeIdentityAiSchema, "free_identity", ctx.userId);
  }

  generatePremiumDossier(ctx: NarrativeContext, identity: FreeIdentity) {
    return this.run(this.models.premium, "medium", 16000, premiumDossierPrompt(ctx.universe, ctx.profile, identity), PremiumDossierAiSchema, "premium_dossier", ctx.userId);
  }
}
