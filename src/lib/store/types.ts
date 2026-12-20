import type { FreeIdentity } from "../schemas";
import type {
  GenerationLogRecord, LifeEventRecord, LifeRecord, NewProfile, PremiumStatus, ProductId,
  ProfileRecord, PurchaseRecord, SubscriptionRecord, SubscriptionSnapshot, UserRecord,
} from "../types";

export interface AdminStats {
  users: number;
  usersWithEmail: number;
  lives: number;
  premiumLives: number;
  purchasesPaid: number;
  revenueByCurrency: Record<string, number>;
  activeSubscribers: number;
  /** Monthly recurring revenue in minor units, yearly plans counted at 1/12. */
  mrrByCurrency: Record<string, number>;
  aiCostUsdTotal: number;
  aiCostUsdToday: number;
  generationErrors: number;
  livesByUniverse: Record<string, number>;
  recentPurchases: PurchaseRecord[];
  recentLogs: GenerationLogRecord[];
}

/**
 * Persistence boundary. All authorisation decisions are made in the service
 * layer before these methods are called; implementations must therefore only
 * ever be used server-side (the Supabase one uses the service-role key).
 */
export interface Repository {
  // users
  createUser(): Promise<UserRecord>;
  getUser(id: string): Promise<UserRecord | null>;
  getUserByEmail(email: string): Promise<UserRecord | null>;
  setUserEmail(id: string, email: string): Promise<void>;
  addCredits(userId: string, delta: number): Promise<void>;
  /** Atomically consume one credit. Returns false when none are available. */
  consumeCredit(userId: string): Promise<boolean>;
  /** Move everything owned by `fromId` to `toId` and delete `fromId`. */
  mergeUsers(fromId: string, toId: string): Promise<void>;
  /** Delete personal data. Purchases are retained (anonymised) for accounting. */
  deleteUserData(userId: string): Promise<void>;

  // profiles
  createProfile(p: NewProfile): Promise<ProfileRecord>;
  getProfile(id: string): Promise<ProfileRecord | null>;
  clearProfilePhoto(id: string): Promise<void>;
  listProfilesWithPhotosBefore(iso: string): Promise<ProfileRecord[]>;

  // lives
  createLife(input: { userId: string; profileId: string; universeId: string; identity: FreeIdentity }): Promise<LifeRecord>;
  getLife(id: string): Promise<LifeRecord | null>;
  listLivesByUser(userId: string): Promise<LifeRecord[]>;
  countLivesByUserSince(userId: string, iso: string): Promise<number>;
  updateLife(id: string, patch: Partial<Pick<LifeRecord, "premium" | "premium_status" | "portrait_url" | "current_state">>): Promise<void>;
  /** Compare-and-set on premium_status. Returns true if this caller won. */
  transitionPremiumStatus(id: string, from: PremiumStatus[], to: PremiumStatus): Promise<boolean>;

  // interactive chapters (life_events)
  /** Oldest first. */
  listLifeEvents(lifeId: string): Promise<LifeEventRecord[]>;
  /** Fails if this life already has an event for the same chapter number (state_changes.chapter). */
  createLifeEvent(e: Omit<LifeEventRecord, "id" | "created_at">): Promise<LifeEventRecord>;
  /** Compare-and-set: records the choice only if none was made yet. Returns true if this caller won. */
  claimLifeEventChoice(eventId: string, choice: string): Promise<boolean>;
  /** Undoes a claim when the next chapter could not be written. */
  releaseLifeEventChoice(eventId: string): Promise<void>;
  updateLifeEvent(eventId: string, patch: Partial<Pick<LifeEventRecord, "consequences" | "state_changes">>): Promise<void>;
  deleteLifeEvents(lifeId: string): Promise<void>;

  // purchases
  createPurchase(p: Omit<PurchaseRecord, "id" | "created_at">): Promise<PurchaseRecord>;
  getPurchaseBySession(sessionId: string): Promise<PurchaseRecord | null>;
  /** Oldest first. */
  listPurchasesByLife(lifeId: string): Promise<PurchaseRecord[]>;
  /** Atomically move pending -> paid. Returns the record only for the caller that won. */
  markPurchasePaid(sessionId: string, paymentId: string | null): Promise<PurchaseRecord | null>;
  setPurchaseStatus(sessionId: string, status: PurchaseRecord["status"]): Promise<void>;

  // subscriptions
  /** All of a user's subscriptions, newest first. */
  listSubscriptionsByUser(userId: string): Promise<SubscriptionRecord[]>;
  getSubscriptionByProviderId(providerSubscriptionId: string): Promise<SubscriptionRecord | null>;
  /** Insert or update by provider_subscription_id. Allowance counters are preserved. */
  upsertSubscription(snapshot: SubscriptionSnapshot & { user_id: string }): Promise<SubscriptionRecord>;
  /** Atomically use one included dossier in the allowance window. Returns false when none are left. */
  consumePlusDossier(subscriptionId: string, windowStart: string, limit: number): Promise<boolean>;

  // generation logs / cost control
  logGeneration(log: Omit<GenerationLogRecord, "id" | "created_at">): Promise<void>;
  sumGenerationCostSince(iso: string, types?: GenerationLogRecord["generation_type"][]): Promise<number>;
  /** Successful generations of a type for one user since a time. */
  countGenerationsSince(userId: string, type: GenerationLogRecord["generation_type"], iso: string): Promise<number>;

  // universes
  getUniverseOverrides(): Promise<Record<string, { active: boolean }>>;
  setUniverseActive(id: string, active: boolean): Promise<void>;

  // binary storage
  putPhoto(path: string, data: Buffer, contentType: string): Promise<void>;
  getPhoto(path: string): Promise<{ data: Buffer; contentType: string } | null>;
  /** A short-lived URL an outside service can fetch the photo from, or null if the store can't make one. */
  getPhotoUrl(path: string, seconds: number): Promise<string | null>;
  deletePhoto(path: string): Promise<void>;
  /** Stores a portrait and returns a URL the browser can load. */
  putPortrait(path: string, data: Buffer, contentType: string): Promise<string>;

  adminStats(): Promise<AdminStats>;
}

export type { ProductId };
