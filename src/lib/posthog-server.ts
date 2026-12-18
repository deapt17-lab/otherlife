import { PostHog } from "posthog-node";

let client: PostHog | null = null;
let warned = false;

/** Server-side PostHog client, or null when no key is configured (never breaks the app). */
export function getPostHogServer(): PostHog | null {
  const key = process.env.NEXT_PUBLIC_POSTHOG_KEY;
  if (!key) {
    if (!warned && process.env.NODE_ENV !== "production") {
      warned = true;
      console.warn("NEXT_PUBLIC_POSTHOG_KEY variable required by PostHog is missing or un-configured, this causes events to be silently missed. This error stops appearing once NEXT_PUBLIC_POSTHOG_KEY is configured");
    }
    return null;
  }
  client ??= new PostHog(key, {
    host: process.env.NEXT_PUBLIC_POSTHOG_HOST || undefined,
    flushAt: 1,
    flushInterval: 0,
    requestTimeout: 2000,
    captureAiRequestTimeoutMs: 2000,
    fetchRetryCount: 0,
    // The questionnaire text a visitor types must never reach analytics (see /privacy), so AI events
    // carry metadata only. Set to false to also capture prompts and completions.
    privacyMode: true,
    // Uncaught exceptions and unhandled rejections, Node.js runtime only (edge can't register process listeners).
    enableExceptionAutocapture: process.env.NEXT_RUNTIME === "nodejs",
  });
  return client;
}

export interface AiGenerationEvent {
  /** Owner of the request; omit for an anonymous (personless) event. */
  distinctId?: string | null;
  /** One id per turn; every call in the turn shares it. */
  traceId: string;
  /** Groups related traces; null for a one-shot generation. */
  sessionId: string | null;
  spanName: string;
  model: string;
  provider: string;
  inputTokens: number;
  outputTokens: number;
  /** Seconds. */
  latency: number;
  totalCostUsd?: number;
  stopReason?: string | null;
  isError?: boolean;
  /** Error class only, never the message (it can echo prompt text). */
  errorName?: string;
  cacheReadInputTokens?: number;
  cacheCreationInputTokens?: number;
  maxTokens?: number;
}

/**
 * Captures an LLM call as an `$ai_generation` event (manual capture: the Anthropic wrapper doesn't cover
 * `beta.messages.parse`). Prompt and completion content is deliberately left out ($ai_input / $ai_output_choices)
 * to honour the privacy policy. Bounded wait, errors swallowed, so a PostHog outage never fails the LLM call.
 */
export async function captureAiGeneration(e: AiGenerationEvent) {
  try {
    const ph = getPostHogServer();
    if (!ph) return;
    await ph.captureAiImmediate({
      distinctId: e.distinctId || crypto.randomUUID(),
      event: "$ai_generation",
      properties: {
        $ai_trace_id: e.traceId,
        $ai_session_id: e.sessionId,
        $ai_span_name: e.spanName,
        $ai_model: e.model,
        $ai_provider: e.provider,
        $ai_input_tokens: e.inputTokens,
        $ai_output_tokens: e.outputTokens,
        $ai_latency: e.latency,
        $ai_stream: false,
        ...(e.totalCostUsd !== undefined && { $ai_total_cost_usd: e.totalCostUsd }),
        ...(e.stopReason && { $ai_stop_reason: e.stopReason }),
        ...(e.maxTokens !== undefined && { $ai_max_tokens: e.maxTokens }),
        ...(e.cacheReadInputTokens !== undefined && { $ai_cache_read_input_tokens: e.cacheReadInputTokens }),
        ...(e.cacheCreationInputTokens !== undefined && { $ai_cache_creation_input_tokens: e.cacheCreationInputTokens }),
        ...(e.isError && { $ai_is_error: true, $ai_error: e.errorName ?? "Error" }),
        ...(!e.distinctId && { $process_person_profile: false }),
      },
    });
  } catch {
    // analytics must never fail the LLM call
  }
}

/**
 * Captures a server-side event and waits (briefly, errors swallowed) for it to send, since route
 * handlers are torn down per invocation. Pass the owner's id as distinctId; omit it for a personless event.
 */
export async function captureServer(distinctId: string | null | undefined, event: string, properties?: Record<string, unknown>) {
  try {
    const ph = getPostHogServer();
    if (!ph) return;
    ph.capture({
      distinctId: distinctId || crypto.randomUUID(),
      event,
      properties: distinctId ? properties : { ...properties, $process_person_profile: false },
    });
    await ph.flush().catch(() => {});
  } catch {
    // analytics must never fail the request
  }
}
