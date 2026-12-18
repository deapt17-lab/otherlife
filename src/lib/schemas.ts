import { z } from "zod";
import { UNIVERSE_IDS } from "./universes";

/* ------------------------------------------------------------------ */
/* User input (untrusted)                                              */
/* ------------------------------------------------------------------ */

const shortText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    // strip control characters and angle brackets that could be used for markup/prompt tricks
    .transform((s) => s.replace(/[\u0000-\u001f\u007f<>`]/g, " ").replace(/\s+/g, " ").trim());

export const AGE_RANGES = ["18-24", "25-34", "35-44", "45-54", "55+"] as const;
export const INTEREST_OPTIONS = [
  "Art", "Science", "Travel", "Power", "Music", "Technology", "Nature", "Philosophy",
  "Business", "Sport", "Writing", "Food", "Fashion", "History", "Adventure", "Love",
] as const;
export const PERSONALITY_OPTIONS = [
  "Ambitious", "Curious", "Loyal", "Rebellious", "Calm", "Charismatic",
  "Strategic", "Romantic", "Independent", "Kind", "Bold", "Reflective",
] as const;
export const CORE_DRIVES = ["Power", "Freedom", "Knowledge", "Love"] as const;

export const ProfileInputSchema = z.object({
  firstName: shortText(40).pipe(z.string().min(1, "Tell us your first name")),
  ageRange: z.enum(AGE_RANGES),
  interests: z.array(z.enum(INTEREST_OPTIONS)).min(1, "Pick at least one interest").max(5),
  personality: z.array(z.enum(PERSONALITY_OPTIONS)).max(3).default([]),
  occupation: shortText(60).optional().default(""),
  ambition: shortText(160).optional().default(""),
  /** "What matters most to you?" */
  motivation: shortText(160).optional().default(""),
  /** "Would you choose power, freedom, knowledge or love?" */
  coreDrive: z.enum(CORE_DRIVES).optional(),
  /** "What is one path in life you never pursued?" */
  roadNotTaken: shortText(160).optional().default(""),
});
export type ProfileInput = z.infer<typeof ProfileInputSchema>;

export const PHOTO_MAX_BYTES = 2_500_000;

export const CreateLifeRequestSchema = z.object({
  universeId: z.enum(UNIVERSE_IDS),
  profile: ProfileInputSchema,
  /** Optional JPEG/PNG/WebP data URL, already downscaled on the client. */
  photo: z
    .string()
    .regex(/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/, "Unsupported photo format")
    .max(Math.ceil((PHOTO_MAX_BYTES * 4) / 3) + 40)
    .optional(),
  photoConsent: z.boolean().optional().default(false),
  /** Honeypot: real users never fill this in. */
  website: z.string().max(0).optional(),
  turnstileToken: z.string().max(4096).optional(),
}).refine((v) => !v.photo || v.photoConsent, {
  message: "Please confirm you have permission to use this photo",
  path: ["photoConsent"],
});

/* ------------------------------------------------------------------ */
/* AI output. Two layers:                                              */
/*  - *AiSchema: what the model is asked to produce (structured output) */
/*  - *Schema:   stricter app-level validation before anything is saved */
/* ------------------------------------------------------------------ */

export const FreeIdentityAiSchema = z.object({
  characterName: z.string(),
  characterTitle: z.string(),
  year: z.string(),
  location: z.string(),
  occupation: z.string(),
  socialPosition: z.string(),
  shortBiography: z.string(),
  traits: z.array(z.string()),
  motto: z.string(),
  pivotalDecision: z.string(),
});

export const FreeIdentitySchema = z.object({
  characterName: z.string().trim().min(2).max(80),
  characterTitle: z.string().trim().min(3).max(80),
  year: z.string().trim().min(1).max(40),
  location: z.string().trim().min(2).max(80),
  occupation: z.string().trim().min(2).max(120),
  socialPosition: z.string().trim().min(2).max(120),
  shortBiography: z.string().trim().min(120).max(1600),
  traits: z.array(z.string().trim().min(2).max(40)).min(3).max(6),
  motto: z.string().trim().min(5).max(160),
  pivotalDecision: z.string().trim().min(20).max(600),
});
export type FreeIdentity = z.infer<typeof FreeIdentitySchema>;

const RelationshipAi = z.object({ name: z.string(), role: z.string(), description: z.string() });
const TimelineAi = z.object({ age: z.number(), year: z.string(), title: z.string(), description: z.string() });
const DecisionAi = z.object({ title: z.string(), description: z.string(), consequence: z.string() });

export const PremiumDossierAiSchema = z.object({
  fullBiography: z.array(z.string()),
  personality: z.string(),
  strengths: z.array(z.string()),
  flaws: z.array(z.string()),
  motivations: z.array(z.string()),
  relationships: z.array(RelationshipAi),
  timeline: z.array(TimelineAi),
  definingDecisions: z.array(DecisionAi),
  internalConflict: z.string(),
  lifePhilosophy: z.string(),
  philosophicalReflection: z.string(),
  imagePrompt: z.string(),
  initialScenario: z.object({
    situation: z.string(),
    choices: z.array(z.string()),
  }),
});

export const PremiumDossierSchema = z.object({
  fullBiography: z.array(z.string().trim().min(40).max(1500)).min(3).max(8),
  personality: z.string().trim().min(20).max(800),
  strengths: z.array(z.string().trim().min(2).max(80)).min(2).max(6),
  flaws: z.array(z.string().trim().min(2).max(80)).min(2).max(6),
  motivations: z.array(z.string().trim().min(2).max(160)).min(1).max(5),
  relationships: z
    .array(z.object({
      name: z.string().trim().min(2).max(80),
      role: z.string().trim().min(2).max(80),
      description: z.string().trim().min(10).max(400),
    }))
    .min(2).max(6),
  timeline: z
    .array(z.object({
      age: z.number().int().min(0).max(1000),
      year: z.string().trim().min(1).max(40),
      title: z.string().trim().min(2).max(100),
      description: z.string().trim().min(10).max(500),
    }))
    .min(4).max(10),
  definingDecisions: z
    .array(z.object({
      title: z.string().trim().min(2).max(100),
      description: z.string().trim().min(10).max(500),
      consequence: z.string().trim().min(10).max(500),
    }))
    .min(2).max(5),
  internalConflict: z.string().trim().min(20).max(800),
  lifePhilosophy: z.string().trim().min(10).max(600),
  philosophicalReflection: z.string().trim().min(40).max(1500),
  imagePrompt: z.string().trim().min(20).max(1200),
  initialScenario: z.object({
    situation: z.string().trim().min(20).max(800),
    choices: z.array(z.string().trim().min(3).max(200)).min(2).max(4),
  }),
});
export type PremiumDossier = z.infer<typeof PremiumDossierSchema>;

export class AiOutputValidationError extends Error {
  constructor(message: string, public readonly issues: unknown) {
    super(message);
    this.name = "AiOutputValidationError";
  }
}

type Issue = { code: string; path: PropertyKey[]; maximum?: unknown; expected?: unknown };

function truncateText(text: string, max: number): string {
  if (text.length <= max) return text;
  const cut = text.slice(0, max - 1);
  const sentence = cut.lastIndexOf(". ");
  if (sentence > max * 0.6) return cut.slice(0, sentence + 1);
  const space = cut.lastIndexOf(" ");
  return (space > max * 0.6 ? cut.slice(0, space) : cut).trimEnd() + "…";
}

/**
 * Models sometimes overshoot a length or count limit by a little. Rather than
 * throw away an otherwise good (and paid-for) generation, trim strings and
 * lists that are too long and round non-integer ages, then validate again.
 * Anything missing or too short still fails.
 */
function repairOverflows(raw: unknown, issues: readonly Issue[]): unknown {
  if (!raw || typeof raw !== "object") return raw;
  const copy = structuredClone(raw) as Record<PropertyKey, unknown>;
  for (const issue of issues) {
    if (issue.path.length === 0) continue;
    let parent: unknown = copy;
    for (const key of issue.path.slice(0, -1)) {
      parent = (parent as Record<PropertyKey, unknown> | undefined)?.[key];
    }
    if (!parent || typeof parent !== "object") continue;
    const obj = parent as Record<PropertyKey, unknown>;
    const key = issue.path[issue.path.length - 1];
    const value = obj[key];
    if (issue.code === "too_big" && typeof issue.maximum === "number") {
      if (typeof value === "string") obj[key] = truncateText(value.trim(), issue.maximum);
      else if (Array.isArray(value)) obj[key] = value.slice(0, issue.maximum);
      else if (typeof value === "number") obj[key] = issue.maximum;
    } else if (typeof value === "number" && issue.expected === "int") {
      obj[key] = Math.round(value);
    } else if (typeof value === "string" && (issue.expected === "int" || issue.expected === "number") && /^\s*-?\d+(\.\d+)?\s*$/.test(value)) {
      obj[key] = Math.round(Number(value));
    }
  }
  return copy;
}

function describeIssues(issues: readonly { path: PropertyKey[]; message: string }[]): string {
  return issues.slice(0, 5).map((i) => `${i.path.map(String).join(".") || "(root)"}: ${i.message}`).join("; ");
}

function validateWithRepair<T>(schema: z.ZodType<T>, raw: unknown, label: string): T {
  let current = raw;
  let result = schema.safeParse(current);
  for (let attempt = 0; attempt < 3 && !result.success; attempt++) {
    const repaired = repairOverflows(current, result.error.issues as unknown as Issue[]);
    if (repaired === current) break;
    current = repaired;
    result = schema.safeParse(current);
  }
  if (!result.success) {
    throw new AiOutputValidationError(`${label} failed validation (${describeIssues(result.error.issues)})`, result.error.issues);
  }
  return result.data;
}

export function validateFreeIdentity(raw: unknown): FreeIdentity {
  return validateWithRepair(FreeIdentitySchema, raw, "Free identity");
}

export function validatePremiumDossier(raw: unknown): PremiumDossier {
  const data = validateWithRepair(PremiumDossierSchema, raw, "Premium dossier");
  // Timeline must be chronological for display.
  return { ...data, timeline: [...data.timeline].sort((a, b) => a.age - b.age) };
}
