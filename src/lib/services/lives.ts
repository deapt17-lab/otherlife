import { getNarrativeProvider } from "../ai";
import { NarrativeRefusalError } from "../ai/anthropic";
import { config } from "../env";
import { canStartPremiumGeneration, canViewPremium, isOwner } from "../entitlements";
import { getImageProvider } from "../images";
import { screenText } from "../moderation";
import {
  AiOutputValidationError, validateFreeIdentity, validatePremiumDossier,
  type FreeIdentity, type PremiumDossier, type ProfileInput,
} from "../schemas";
import { getRepository } from "../store";
import type { LifeRecord, PremiumStatus, UserRecord } from "../types";
import { getUniverse } from "../universes";
import { randomToken } from "../crypto";

export class ServiceError extends Error {
  constructor(message: string, public readonly status: number, public readonly code: string) {
    super(message);
    this.name = "ServiceError";
  }
}

function startOfTodayIso() { const d = new Date(); d.setUTCHours(0, 0, 0, 0); return d.toISOString(); }

export async function isUniverseActive(id: string): Promise<boolean> {
  if (!getUniverse(id)) return false;
  const overrides = await getRepository().getUniverseOverrides();
  return overrides[id]?.active ?? true;
}

/** Throws when today's spend on free generations has hit the configured cap. */
export async function assertFreeBudget() {
  const spent = await getRepository().sumGenerationCostSince(startOfTodayIso(), ["free_identity"]);
  if (spent >= config.aiDailyBudgetUsd()) {
    throw new ServiceError("The multiverse is busy right now. Please try again a little later.", 503, "budget_exhausted");
  }
}

function friendlyAiError(e: unknown): ServiceError {
  console.error("[generation] failed:", e instanceof Error ? `${e.name}: ${e.message}` : e);
  if (e instanceof NarrativeRefusalError) return new ServiceError(e.message, 422, "refused");
  if (e instanceof AiOutputValidationError) return new ServiceError("The story came out garbled. Please try again.", 502, "invalid_output");
  return new ServiceError("We couldn't reach the other side. Please try again.", 502, "generation_failed");
}

export async function createFreeLife(input: {
  user: UserRecord;
  universeId: string;
  profile: ProfileInput;
  photo?: { data: Buffer; contentType: string };
  photoConsent: boolean;
}): Promise<LifeRecord> {
  const repo = getRepository();
  const universe = getUniverse(input.universeId);
  if (!universe || !(await isUniverseActive(universe.id))) throw new ServiceError("That universe is not available.", 400, "bad_universe");

  const screen = screenText(input.profile.firstName, input.profile.occupation, input.profile.ambition, input.profile.motivation);
  if (!screen.ok) throw new ServiceError(screen.reason, 422, "moderation");

  const todays = await repo.countLivesByUserSince(input.user.id, startOfTodayIso());
  if (todays >= config.maxFreeLivesPerUserPerDay()) {
    throw new ServiceError("You've explored a lot of lives today. Come back tomorrow for more.", 429, "user_daily_limit");
  }
  await assertFreeBudget();

  const provider = getNarrativeProvider("free");
  const started = Date.now();
  let identity: FreeIdentity;
  try {
    const { data, usage } = await provider.generateFreeIdentity({ universe, profile: input.profile, seed: randomToken(6) });
    identity = validateFreeIdentity(data);
    await repo.logGeneration({
      life_id: null, user_id: input.user.id, provider: usage.provider, model: usage.model, generation_type: "free_identity",
      input_tokens: usage.inputTokens, output_tokens: usage.outputTokens, estimated_cost_usd: usage.costUsd,
      processing_ms: Date.now() - started, status: "success", error: null,
    });
  } catch (e) {
    await repo.logGeneration({
      life_id: null, user_id: input.user.id, provider: provider.name, model: "-", generation_type: "free_identity",
      input_tokens: 0, output_tokens: 0, estimated_cost_usd: 0, processing_ms: Date.now() - started,
      status: "error", error: e instanceof Error ? e.message.slice(0, 500) : "unknown",
    });
    throw friendlyAiError(e);
  }

  let photoPath: string | null = null;
  if (input.photo && input.photoConsent) {
    const ext = input.photo.contentType.split("/")[1] ?? "jpg";
    photoPath = `${input.user.id}/${randomToken(12)}.${ext}`;
    await repo.putPhoto(photoPath, input.photo.data, input.photo.contentType);
  }

  const profile = await repo.createProfile({
    ...input.profile, userId: input.user.id, photoPath, consent: !!photoPath,
  });
  return repo.createLife({ userId: input.user.id, profileId: profile.id, universeId: universe.id, identity });
}

/**
 * Generates the premium dossier and portrait. Must only be reached after the
 * backend has verified payment (premium_status = paid). A compare-and-set on
 * premium_status ensures a single concurrent generation per life.
 */
export async function generatePremium(lifeId: string, userId: string): Promise<LifeRecord> {
  const repo = getRepository();
  const life = await repo.getLife(lifeId);
  if (!life || !isOwner(life, userId)) throw new ServiceError("Not found", 404, "not_found");
  if (life.premium_status === "ready" || life.premium_status === "generating") return life;
  if (!canStartPremiumGeneration(life)) throw new ServiceError("Payment required", 402, "payment_required");

  const won = await repo.transitionPremiumStatus(lifeId, ["paid", "failed"], "generating");
  if (!won) return (await repo.getLife(lifeId))!;

  const profileRec = await repo.getProfile(life.profile_id);
  const universe = getUniverse(life.universe_id)!;
  const profile: ProfileInput = {
    firstName: profileRec?.first_name ?? life.character_name.split(" ")[0],
    ageRange: (profileRec?.age_range ?? "25-34") as ProfileInput["ageRange"],
    interests: (profileRec?.interests ?? ["History"]) as ProfileInput["interests"],
    personality: (profileRec?.personality ?? []) as ProfileInput["personality"],
    occupation: profileRec?.occupation ?? "", ambition: profileRec?.ambition ?? "", motivation: profileRec?.motivation ?? "",
  };

  const narrative = getNarrativeProvider("premium");
  let dossier: PremiumDossier;
  const t0 = Date.now();
  try {
    const { data, usage } = await narrative.generatePremiumDossier({ universe, profile, seed: life.id }, life.free_identity);
    dossier = validatePremiumDossier(data);
    await repo.logGeneration({
      life_id: lifeId, user_id: userId, provider: usage.provider, model: usage.model, generation_type: "premium_dossier",
      input_tokens: usage.inputTokens, output_tokens: usage.outputTokens, estimated_cost_usd: usage.costUsd,
      processing_ms: Date.now() - t0, status: "success", error: null,
    });
  } catch (e) {
    await repo.logGeneration({
      life_id: lifeId, user_id: userId, provider: narrative.name, model: "-", generation_type: "premium_dossier",
      input_tokens: 0, output_tokens: 0, estimated_cost_usd: 0, processing_ms: Date.now() - t0,
      status: "error", error: e instanceof Error ? e.message.slice(0, 500) : "unknown",
    });
    await repo.transitionPremiumStatus(lifeId, ["generating"], "failed");
    throw friendlyAiError(e);
  }

  // Portrait failure should not block the written dossier; it can be retried.
  let portraitUrl: string | null = life.portrait_url;
  const images = getImageProvider();
  const t1 = Date.now();
  try {
    let referenceImage: string | undefined;
    if (profileRec?.photo_path && profileRec.consent_status === "photo_consented") {
      const photo = await repo.getPhoto(profileRec.photo_path);
      if (photo) referenceImage = `data:${photo.contentType};base64,${photo.data.toString("base64")}`;
    }
    const portrait = await images.generatePortrait({
      prompt: dossier.imagePrompt, universe, title: life.character_title, name: life.character_name, referenceImage,
    });
    const ext = portrait.contentType.includes("svg") ? "svg" : portrait.contentType.includes("png") ? "png" : "jpg";
    portraitUrl = await repo.putPortrait(`${life.id}-${randomToken(8)}.${ext}`, portrait.data, portrait.contentType);
    await repo.logGeneration({
      life_id: lifeId, user_id: userId, provider: images.name, model: portrait.model, generation_type: "portrait",
      input_tokens: 0, output_tokens: 0, estimated_cost_usd: portrait.costUsd, processing_ms: Date.now() - t1, status: "success", error: null,
    });
  } catch (e) {
    await repo.logGeneration({
      life_id: lifeId, user_id: userId, provider: images.name, model: "-", generation_type: "portrait",
      input_tokens: 0, output_tokens: 0, estimated_cost_usd: 0, processing_ms: Date.now() - t1,
      status: "error", error: e instanceof Error ? e.message.slice(0, 500) : "unknown",
    });
  } finally {
    // Retention policy: the reference photo is deleted as soon as it has been used.
    if (profileRec?.photo_path) {
      await repo.deletePhoto(profileRec.photo_path).catch(() => {});
      await repo.clearProfilePhoto(profileRec.id);
    }
  }

  await repo.updateLife(lifeId, {
    premium: dossier,
    portrait_url: portraitUrl,
    current_state: { chapter: 0, scenario: dossier.initialScenario },
  });
  await repo.transitionPremiumStatus(lifeId, ["generating"], "ready");
  return (await repo.getLife(lifeId))!;
}

/** What a viewer is allowed to see. Never send a LifeRecord to the client directly. */
export interface LifeView {
  id: string;
  universeId: string;
  identity: FreeIdentity;
  premiumStatus: PremiumStatus;
  premium: PremiumDossier | null;
  portraitUrl: string | null;
  isOwner: boolean;
  createdAt: string;
}

export function toLifeView(life: LifeRecord, viewerId: string | null | undefined): LifeView {
  const owner = isOwner(life, viewerId);
  const premiumVisible = canViewPremium(life, viewerId);
  return {
    id: life.id,
    universeId: life.universe_id,
    identity: life.free_identity,
    premiumStatus: owner ? life.premium_status : (life.premium_status === "ready" ? "ready" : "locked"),
    premium: premiumVisible ? life.premium : null,
    portraitUrl: life.premium_status === "ready" ? life.portrait_url : null,
    isOwner: owner,
    createdAt: life.created_at,
  };
}
