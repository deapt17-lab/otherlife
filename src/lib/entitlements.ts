import type { LifeRecord } from "./types";

/** Only the owner can see a life's dossier page. Public viewers get the share card. */
export function isOwner(life: Pick<LifeRecord, "user_id">, viewerId: string | null | undefined): boolean {
  return !!viewerId && life.user_id === viewerId;
}

/** Premium content is served only after a verified payment AND successful generation. */
export function canViewPremium(life: Pick<LifeRecord, "user_id" | "premium_status">, viewerId: string | null | undefined): boolean {
  return isOwner(life, viewerId) && life.premium_status === "ready";
}

/** Premium generation may start only once payment is verified (or a previous attempt failed). */
export function canStartPremiumGeneration(life: Pick<LifeRecord, "premium_status">): boolean {
  return life.premium_status === "paid" || life.premium_status === "failed";
}

export function hasPaid(life: Pick<LifeRecord, "premium_status">): boolean {
  return life.premium_status !== "locked";
}
