/**
 * Centralised, typed access to configuration. Everything that can cost money
 * defaults to a mock so routine development never needs paid API keys.
 */
function str(name: string, fallback = ""): string {
  const v = process.env[name];
  return v === undefined || v === "" ? fallback : v;
}
function num(name: string, fallback: number): number {
  const v = Number(process.env[name]);
  return Number.isFinite(v) && process.env[name] !== "" && process.env[name] !== undefined ? v : fallback;
}

export const isProduction = process.env.NODE_ENV === "production";

export const config = {
  appUrl: () => str("NEXT_PUBLIC_APP_URL", "http://localhost:3000").replace(/\/$/, ""),
  /** Secret used to sign owner cookies and recovery links. */
  sessionSecret: () => {
    const s = str("SESSION_SECRET");
    if (!s) {
      if (isProduction) throw new Error("SESSION_SECRET must be set in production");
      return "dev-only-insecure-session-secret-change-me";
    }
    return s;
  },

  dataStore: () => str("DATA_STORE", "memory") as "memory" | "supabase",
  supabaseUrl: () => str("SUPABASE_URL"),
  supabaseServiceRoleKey: () => str("SUPABASE_SERVICE_ROLE_KEY"),

  /**
   * Narrative engine per tier. AI_PROVIDER sets both; AI_PROVIDER_FREE /
   * AI_PROVIDER_PREMIUM override it. Keeping the free tier on "mock" means
   * AI is only paid for after a customer has paid.
   */
  aiProviderFree: () => str("AI_PROVIDER_FREE", str("AI_PROVIDER", "mock")) as "mock" | "anthropic",
  aiProviderPremium: () => str("AI_PROVIDER_PREMIUM", str("AI_PROVIDER", "mock")) as "mock" | "anthropic",
  anthropicModelFree: () => str("ANTHROPIC_MODEL_FREE", "claude-haiku-5-5"),
  anthropicModelPremium: () => str("ANTHROPIC_MODEL_PREMIUM", "claude-opus-5-5"),
  /** Interactive chapters. Defaults to the premium model. */
  anthropicModelStory: () => str("ANTHROPIC_MODEL_STORY", str("ANTHROPIC_MODEL_PREMIUM", "claude-opus-5-5")),
  /** Fair-use cap on interactive chapters per member per day. */
  storyChaptersPerDay: () => num("STORY_CHAPTERS_PER_DAY", 40),

  imageProvider: () => str("IMAGE_PROVIDER", "mock") as "mock" | "fal",
  falKey: () => str("FAL_KEY"),
  falModel: () => str("FAL_MODEL", "fal-ai/flux/dev"),
  falReferenceModel: () => str("FAL_REFERENCE_MODEL", "fal-ai/flux-pro/kontext"),
  falCostPerImageUsd: () => num("FAL_COST_PER_IMAGE_USD", 0.03),
  falReferenceCostUsd: () => num("FAL_REFERENCE_COST_USD", 0.04),

  paymentsProvider: () => str("PAYMENTS_PROVIDER", "mock") as "mock" | "stripe",
  stripeSecretKey: () => str("STRIPE_SECRET_KEY"),
  stripeWebhookSecret: () => str("STRIPE_WEBHOOK_SECRET"),
  allowMockPayments: () => !isProduction || str("ALLOW_MOCK_PAYMENTS") === "true",

  /** Otherlife+ memberships. Off until the interactive mode it's sold on is live. */
  plusEnabled: () => str("PLUS_ENABLED", isProduction ? "false" : "true") === "true",

  resendApiKey: () => str("RESEND_API_KEY"),
  emailFrom: () => str("EMAIL_FROM", "Otherlife <hello@example.com>"),

  adminPassword: () => str("ADMIN_PASSWORD"),
  cronSecret: () => str("CRON_SECRET"),
  turnstileSecret: () => str("TURNSTILE_SECRET_KEY"),

  aiDailyBudgetUsd: () => num("AI_DAILY_BUDGET_USD", 20),
  maxFreeLivesPerUserPerDay: () => num("MAX_FREE_LIVES_PER_USER_PER_DAY", 8),
  photoRetentionDays: () => num("PHOTO_RETENTION_DAYS", 7),
};
