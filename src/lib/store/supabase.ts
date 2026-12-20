import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { AdminStats, Repository } from "./types";
import type { GenerationLogRecord, LifeEventRecord, LifeRecord, ProfileRecord, PurchaseRecord, SubscriptionRecord, SubscriptionSnapshot, UserRecord } from "../types";
import { subscriptionStats } from "./memory";
import { getUniverse } from "../universes";

function must<T>(r: { data: T | null; error: { message: string } | null }): T {
  if (r.error) throw new Error(`Supabase: ${r.error.message}`);
  return r.data as T;
}

/** PostgREST / Postgres "relation does not exist". */
function isMissingTable(e: { code?: string; message: string }): boolean {
  return e.code === "PGRST205" || e.code === "42P01" || /does not exist|could not find the table/i.test(e.message);
}

/** Production repository. Uses the service-role key and must only run server-side. */
export class SupabaseRepository implements Repository {
  private db: SupabaseClient;
  constructor(url: string, serviceRoleKey: string) {
    if (!url || !serviceRoleKey) throw new Error("SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required");
    this.db = createClient(url, serviceRoleKey, { auth: { persistSession: false, autoRefreshToken: false } });
  }

  async createUser() { return must(await this.db.from("users").insert({}).select().single()) as UserRecord; }
  async getUser(id: string) {
    return (must(await this.db.from("users").select().eq("id", id).eq("account_status", "active").maybeSingle()) as UserRecord | null);
  }
  async getUserByEmail(email: string) {
    return (must(await this.db.from("users").select().eq("email", email).eq("account_status", "active").maybeSingle()) as UserRecord | null);
  }
  async setUserEmail(id: string, email: string) { must(await this.db.from("users").update({ email }).eq("id", id)); }
  async addCredits(userId: string, delta: number) { must(await this.db.rpc("add_credits", { p_user: userId, p_delta: delta })); }
  async consumeCredit(userId: string) { return Boolean(must(await this.db.rpc("consume_credit", { p_user: userId }))); }
  async mergeUsers(fromId: string, toId: string) { must(await this.db.rpc("merge_users", { p_from: fromId, p_to: toId })); }
  async deleteUserData(userId: string) {
    const profiles = must(await this.db.from("user_profiles").select("photo_path").eq("user_id", userId)) as { photo_path: string | null }[];
    const paths = profiles.map((p) => p.photo_path).filter((p): p is string => !!p);
    if (paths.length) await this.db.storage.from("photos").remove(paths);
    must(await this.db.from("alternate_lives").delete().eq("user_id", userId));
    must(await this.db.from("user_profiles").delete().eq("user_id", userId));
    must(await this.db.from("users").update({ email: null, credits: 0, account_status: "deleted" }).eq("id", userId));
  }

  async createProfile(p: Parameters<Repository["createProfile"]>[0]) {
    const base = {
      user_id: p.userId, first_name: p.firstName, age_range: p.ageRange, interests: p.interests,
      personality: p.personality, occupation: p.occupation, ambition: p.ambition, motivation: p.motivation,
      consent_status: p.consent ? "photo_consented" : "none", photo_path: p.photoPath,
    };
    const res = await this.db.from("user_profiles")
      .insert({ ...base, core_drive: p.coreDrive ?? "", road_not_taken: p.roadNotTaken }).select().single();
    // Until migration 0003 has run, the new columns don't exist: save without them.
    if (res.error && /core_drive|road_not_taken/.test(res.error.message)) {
      console.warn("[supabase] user_profiles is missing core_drive/road_not_taken; run supabase/migrations/0003_profile_questions.sql");
      return must(await this.db.from("user_profiles").insert(base).select().single()) as ProfileRecord;
    }
    return must(res) as ProfileRecord;
  }
  async getProfile(id: string) { return must(await this.db.from("user_profiles").select().eq("id", id).maybeSingle()) as ProfileRecord | null; }
  async clearProfilePhoto(id: string) { must(await this.db.from("user_profiles").update({ photo_path: null }).eq("id", id)); }
  async listProfilesWithPhotosBefore(iso: string) {
    return must(await this.db.from("user_profiles").select().not("photo_path", "is", null).lt("created_at", iso).limit(500)) as ProfileRecord[];
  }

  async createLife(i: Parameters<Repository["createLife"]>[0]) {
    const insert = () => this.db.from("alternate_lives").insert({
      user_id: i.userId, profile_id: i.profileId, universe_id: i.universeId,
      character_name: i.identity.characterName, character_title: i.identity.characterTitle, free_identity: i.identity,
    }).select().single();
    let r = await insert();
    // A universe added in code but not yet in the universes table: register it once and retry.
    // (The caller has already checked the id against the catalogue.)
    if (r.error?.code === "23503" && /universe/i.test(r.error.message)) {
      must(await this.db.from("universes").upsert({ id: i.universeId, name: getUniverse(i.universeId)?.name ?? i.universeId }, { onConflict: "id", ignoreDuplicates: true }));
      r = await insert();
    }
    return must(r) as LifeRecord;
  }
  async getLife(id: string) {
    if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
    return must(await this.db.from("alternate_lives").select().eq("id", id).maybeSingle()) as LifeRecord | null;
  }
  async listLivesByUser(userId: string) {
    return must(await this.db.from("alternate_lives").select().eq("user_id", userId).order("created_at", { ascending: false }).limit(200)) as LifeRecord[];
  }
  async countLivesByUserSince(userId: string, iso: string) {
    const r = await this.db.from("alternate_lives").select("id", { count: "exact", head: true }).eq("user_id", userId).gte("created_at", iso);
    if (r.error) throw new Error(r.error.message);
    return r.count ?? 0;
  }
  async updateLife(id: string, patch: Parameters<Repository["updateLife"]>[1]) {
    must(await this.db.from("alternate_lives").update({ ...patch, updated_at: new Date().toISOString() }).eq("id", id));
  }
  async transitionPremiumStatus(id: string, from: LifeRecord["premium_status"][], to: LifeRecord["premium_status"]) {
    const rows = must(await this.db.from("alternate_lives")
      .update({ premium_status: to, updated_at: new Date().toISOString() })
      .eq("id", id).in("premium_status", from).select("id")) as unknown[];
    return rows.length === 1;
  }

  async listLifeEvents(lifeId: string) {
    return must(await this.db.from("life_events").select().eq("life_id", lifeId).order("created_at", { ascending: true }).limit(200)) as LifeEventRecord[];
  }
  async createLifeEvent(e: Omit<LifeEventRecord, "id" | "created_at">) {
    return must(await this.db.from("life_events").insert(e).select().single()) as LifeEventRecord;
  }
  async claimLifeEventChoice(eventId: string, choice: string) {
    const rows = must(await this.db.from("life_events").update({ selected_choice: choice })
      .eq("id", eventId).is("selected_choice", null).select("id")) as unknown[];
    return rows.length === 1;
  }
  async releaseLifeEventChoice(eventId: string) {
    must(await this.db.from("life_events").update({ selected_choice: null }).eq("id", eventId));
  }
  async updateLifeEvent(eventId: string, patch: Partial<Pick<LifeEventRecord, "consequences" | "state_changes">>) {
    must(await this.db.from("life_events").update(patch).eq("id", eventId));
  }
  async deleteLifeEvents(lifeId: string) {
    must(await this.db.from("life_events").delete().eq("life_id", lifeId));
  }

  async createPurchase(p: Omit<PurchaseRecord, "id" | "created_at">) {
    return must(await this.db.from("purchases").insert(p).select().single()) as PurchaseRecord;
  }
  async getPurchaseBySession(sessionId: string) {
    return must(await this.db.from("purchases").select().eq("provider_session_id", sessionId).maybeSingle()) as PurchaseRecord | null;
  }
  async listPurchasesByLife(lifeId: string) {
    return must(await this.db.from("purchases").select().eq("life_id", lifeId).order("created_at", { ascending: true }).limit(50)) as PurchaseRecord[];
  }
  async markPurchasePaid(sessionId: string, paymentId: string | null) {
    const rows = must(await this.db.from("purchases").update({ status: "paid", provider_payment_id: paymentId })
      .eq("provider_session_id", sessionId).eq("status", "pending").select()) as PurchaseRecord[];
    return rows[0] ?? null;
  }
  async setPurchaseStatus(sessionId: string, status: PurchaseRecord["status"]) {
    must(await this.db.from("purchases").update({ status }).eq("provider_session_id", sessionId));
  }

  async listSubscriptionsByUser(userId: string) {
    const r = await this.db.from("subscriptions").select().eq("user_id", userId).order("created_at", { ascending: false }).limit(20);
    // Before migration 0004 the table doesn't exist: nobody is a member yet, and pages must keep working.
    if (r.error && isMissingTable(r.error)) return [];
    return must(r) as SubscriptionRecord[];
  }
  async getSubscriptionByProviderId(id: string) {
    return must(await this.db.from("subscriptions").select().eq("provider_subscription_id", id).maybeSingle()) as SubscriptionRecord | null;
  }
  async upsertSubscription(snap: SubscriptionSnapshot & { user_id: string }) {
    return must(await this.db.from("subscriptions")
      .upsert({ ...snap, updated_at: new Date().toISOString() }, { onConflict: "provider_subscription_id" })
      .select().single()) as SubscriptionRecord;
  }
  async consumePlusDossier(subscriptionId: string, windowStart: string, limit: number) {
    return Boolean(must(await this.db.rpc("consume_plus_dossier", { p_sub: subscriptionId, p_window: windowStart, p_limit: limit })));
  }

  async logGeneration(log: Omit<GenerationLogRecord, "id" | "created_at">) {
    must(await this.db.from("generation_logs").insert(log));
  }
  async sumGenerationCostSince(iso: string, types?: GenerationLogRecord["generation_type"][]) {
    return Number(must(await this.db.rpc("sum_generation_cost", { p_since: iso, p_types: types ?? null })) ?? 0);
  }

  async countGenerationsSince(userId: string, type: GenerationLogRecord["generation_type"], iso: string) {
    const r = await this.db.from("generation_logs").select("id", { count: "exact", head: true })
      .eq("user_id", userId).eq("generation_type", type).eq("status", "success").gte("created_at", iso);
    if (r.error) throw new Error(`Supabase: ${r.error.message}`);
    return r.count ?? 0;
  }

  async getUniverseOverrides() {
    const rows = must(await this.db.from("universes").select("id, active")) as { id: string; active: boolean }[];
    return Object.fromEntries(rows.map((r) => [r.id, { active: r.active }]));
  }
  async setUniverseActive(id: string, active: boolean) {
    must(await this.db.from("universes").upsert({ id, active }));
  }

  async putPhoto(path: string, data: Buffer, contentType: string) {
    const r = await this.db.storage.from("photos").upload(path, data, { contentType, upsert: true });
    if (r.error) throw new Error(r.error.message);
  }
  async getPhoto(path: string) {
    const r = await this.db.storage.from("photos").download(path);
    if (r.error || !r.data) return null;
    return { data: Buffer.from(await r.data.arrayBuffer()), contentType: r.data.type || "image/jpeg" };
  }
  async getPhotoUrl(path: string, seconds: number) {
    const r = await this.db.storage.from("photos").createSignedUrl(path, seconds);
    return r.error ? null : r.data.signedUrl;
  }
  async deletePhoto(path: string) { await this.db.storage.from("photos").remove([path]); }
  async putPortrait(path: string, data: Buffer, contentType: string) {
    const r = await this.db.storage.from("portraits").upload(path, data, { contentType, upsert: true });
    if (r.error) throw new Error(r.error.message);
    return this.db.storage.from("portraits").getPublicUrl(path).data.publicUrl;
  }

  private async subscriptionStats() {
    const r = await this.db.from("subscriptions").select("plan, status, current_period_end").gt("current_period_end", new Date().toISOString()).limit(100000);
    // Until migration 0004 has run the table doesn't exist; report zero rather than breaking the admin page.
    if (r.error) return { activeSubscribers: 0, mrrByCurrency: {} };
    return subscriptionStats(r.data as Pick<SubscriptionRecord, "plan" | "status" | "current_period_end">[]);
  }

  async adminStats(): Promise<AdminStats> {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const count = async (table: string, f?: (q: any) => any) => {
      let q = this.db.from(table).select("id", { count: "exact", head: true });
      if (f) q = f(q);
      const r = await q; if (r.error) throw new Error(r.error.message); return r.count ?? 0;
    };
    const today = new Date(); today.setUTCHours(0, 0, 0, 0);
    const paid = must(await this.db.from("purchases").select("amount, currency, provider").eq("status", "paid").limit(10000)) as Pick<PurchaseRecord, "amount" | "currency" | "provider">[];
    const revenueByCurrency: Record<string, number> = {};
    for (const p of paid) if (p.provider !== "credit") revenueByCurrency[p.currency] = (revenueByCurrency[p.currency] ?? 0) + p.amount;
    const universeRows = must(await this.db.from("alternate_lives").select("universe_id").limit(100000)) as { universe_id: string }[];
    const livesByUniverse: Record<string, number> = {};
    for (const r of universeRows) livesByUniverse[r.universe_id] = (livesByUniverse[r.universe_id] ?? 0) + 1;
    return {
      users: await count("users", (q) => q.eq("account_status", "active")),
      usersWithEmail: await count("users", (q) => q.not("email", "is", null)),
      lives: universeRows.length,
      premiumLives: await count("alternate_lives", (q) => q.eq("premium_status", "ready")),
      purchasesPaid: paid.length,
      revenueByCurrency,
      ...(await this.subscriptionStats()),
      aiCostUsdTotal: await this.sumGenerationCostSince("1970-01-01T00:00:00Z"),
      aiCostUsdToday: await this.sumGenerationCostSince(today.toISOString()),
      generationErrors: await count("generation_logs", (q) => q.eq("status", "error")),
      livesByUniverse,
      recentPurchases: must(await this.db.from("purchases").select().order("created_at", { ascending: false }).limit(20)) as PurchaseRecord[],
      recentLogs: must(await this.db.from("generation_logs").select().order("created_at", { ascending: false }).limit(30)) as GenerationLogRecord[],
    };
  }
}
