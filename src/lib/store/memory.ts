import fs from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import type { AdminStats, Repository } from "./types";
import type {
  GenerationLogRecord, LifeEventRecord, LifeRecord, ProfileRecord, PurchaseRecord, SubscriptionRecord, SubscriptionSnapshot, UserRecord,
} from "../types";
import { PLANS, isSubscriptionActive } from "../subscriptions/plans";

interface State {
  users: Record<string, UserRecord>;
  profiles: Record<string, ProfileRecord>;
  lives: Record<string, LifeRecord>;
  purchases: Record<string, PurchaseRecord>;
  subscriptions: Record<string, SubscriptionRecord>;
  events: Record<string, LifeEventRecord>;
  logs: GenerationLogRecord[];
  universes: Record<string, { active: boolean }>;
  blobs: Record<string, { data: string; contentType: string }>;
}

const empty = (): State => ({ users: {}, profiles: {}, lives: {}, purchases: {}, subscriptions: {}, events: {}, logs: [], universes: {}, blobs: {} });
const now = () => new Date().toISOString();
const clone = <T>(v: T): T => structuredClone(v);

/**
 * In-memory repository for local development and tests. Optionally persists
 * to a JSON file so data survives dev-server reloads. Not for production.
 */
export class MemoryRepository implements Repository {
  private s: State;
  constructor(private readonly file?: string) {
    this.s = empty();
    if (file && fs.existsSync(file)) {
      try { this.s = { ...empty(), ...JSON.parse(fs.readFileSync(file, "utf8")) }; } catch { /* start fresh */ }
    }
  }
  private save() {
    if (!this.file) return;
    fs.mkdirSync(path.dirname(this.file), { recursive: true });
    fs.writeFileSync(this.file, JSON.stringify(this.s));
  }

  async createUser() {
    const u: UserRecord = { id: randomUUID(), email: null, credits: 0, account_status: "active", created_at: now() };
    this.s.users[u.id] = u; this.save(); return clone(u);
  }
  async getUser(id: string) { const u = this.s.users[id]; return u && u.account_status === "active" ? clone(u) : null; }
  async getUserByEmail(email: string) {
    const u = Object.values(this.s.users).find((x) => x.email === email && x.account_status === "active");
    return u ? clone(u) : null;
  }
  async setUserEmail(id: string, email: string) { if (this.s.users[id]) { this.s.users[id].email = email; this.save(); } }
  async addCredits(userId: string, delta: number) { if (this.s.users[userId]) { this.s.users[userId].credits += delta; this.save(); } }
  async consumeCredit(userId: string) {
    const u = this.s.users[userId];
    if (!u || u.credits < 1) return false;
    u.credits -= 1; this.save(); return true;
  }
  async mergeUsers(fromId: string, toId: string) {
    if (fromId === toId) return;
    const from = this.s.users[fromId]; const to = this.s.users[toId];
    if (!from || !to) return;
    for (const l of Object.values(this.s.lives)) if (l.user_id === fromId) l.user_id = toId;
    for (const p of Object.values(this.s.profiles)) if (p.user_id === fromId) p.user_id = toId;
    for (const p of Object.values(this.s.purchases)) if (p.user_id === fromId) p.user_id = toId;
    for (const x of Object.values(this.s.subscriptions)) if (x.user_id === fromId) x.user_id = toId;
    to.credits += from.credits;
    delete this.s.users[fromId];
    this.save();
  }
  async deleteUserData(userId: string) {
    for (const [id, l] of Object.entries(this.s.lives)) if (l.user_id === userId) { delete this.s.lives[id]; this.dropEvents(id); }
    for (const [id, p] of Object.entries(this.s.profiles)) {
      if (p.user_id === userId) { if (p.photo_path) delete this.s.blobs[`photos/${p.photo_path}`]; delete this.s.profiles[id]; }
    }
    const u = this.s.users[userId];
    if (u) { u.email = null; u.account_status = "deleted"; u.credits = 0; }
    this.save();
  }

  async createProfile(p: Parameters<Repository["createProfile"]>[0]) {
    const r: ProfileRecord = {
      id: randomUUID(), user_id: p.userId, first_name: p.firstName, age_range: p.ageRange,
      interests: p.interests, personality: p.personality, occupation: p.occupation, ambition: p.ambition,
      motivation: p.motivation, core_drive: p.coreDrive ?? "", road_not_taken: p.roadNotTaken,
      consent_status: p.consent ? "photo_consented" : "none", photo_path: p.photoPath,
      created_at: now(),
    };
    this.s.profiles[r.id] = r; this.save(); return clone(r);
  }
  async getProfile(id: string) { const p = this.s.profiles[id]; return p ? clone(p) : null; }
  async clearProfilePhoto(id: string) { if (this.s.profiles[id]) { this.s.profiles[id].photo_path = null; this.save(); } }
  async listProfilesWithPhotosBefore(iso: string) {
    return Object.values(this.s.profiles).filter((p) => p.photo_path && p.created_at < iso).map(clone);
  }

  async createLife(i: Parameters<Repository["createLife"]>[0]) {
    const t = now();
    const l: LifeRecord = {
      id: randomUUID(), user_id: i.userId, profile_id: i.profileId, universe_id: i.universeId,
      character_name: i.identity.characterName, character_title: i.identity.characterTitle,
      free_identity: i.identity, premium: null, premium_status: "locked", portrait_url: null,
      current_state: {}, created_at: t, updated_at: t,
    };
    this.s.lives[l.id] = l; this.save(); return clone(l);
  }
  async getLife(id: string) { const l = this.s.lives[id]; return l ? clone(l) : null; }
  async listLivesByUser(userId: string) {
    return Object.values(this.s.lives).filter((l) => l.user_id === userId)
      .sort((a, b) => b.created_at.localeCompare(a.created_at)).map(clone);
  }
  async countLivesByUserSince(userId: string, iso: string) {
    return Object.values(this.s.lives).filter((l) => l.user_id === userId && l.created_at >= iso).length;
  }
  async updateLife(id: string, patch: Parameters<Repository["updateLife"]>[1]) {
    const l = this.s.lives[id]; if (!l) return;
    Object.assign(l, clone(patch), { updated_at: now() }); this.save();
  }
  async transitionPremiumStatus(id: string, from: LifeRecord["premium_status"][], to: LifeRecord["premium_status"]) {
    const l = this.s.lives[id];
    if (!l || !from.includes(l.premium_status)) return false;
    l.premium_status = to; l.updated_at = now(); this.save(); return true;
  }

  private dropEvents(lifeId: string) {
    for (const [id, e] of Object.entries(this.s.events)) if (e.life_id === lifeId) delete this.s.events[id];
  }
  async listLifeEvents(lifeId: string) {
    return Object.values(this.s.events).filter((e) => e.life_id === lifeId)
      .sort((a, b) => a.created_at.localeCompare(b.created_at) || Number(a.state_changes.chapter) - Number(b.state_changes.chapter)).map(clone);
  }
  async createLifeEvent(e: Omit<LifeEventRecord, "id" | "created_at">) {
    const dup = Object.values(this.s.events).some((x) => x.life_id === e.life_id && String(x.state_changes.chapter) === String(e.state_changes.chapter));
    if (dup) throw new Error("duplicate chapter");
    const rec: LifeEventRecord = { ...clone(e), id: randomUUID(), created_at: now() };
    this.s.events[rec.id] = rec; this.save(); return clone(rec);
  }
  async claimLifeEventChoice(eventId: string, choice: string) {
    const e = this.s.events[eventId];
    if (!e || e.selected_choice !== null) return false;
    e.selected_choice = choice; this.save(); return true;
  }
  async releaseLifeEventChoice(eventId: string) {
    const e = this.s.events[eventId]; if (e) { e.selected_choice = null; this.save(); }
  }
  async updateLifeEvent(eventId: string, patch: Partial<Pick<LifeEventRecord, "consequences" | "state_changes">>) {
    const e = this.s.events[eventId]; if (e) { Object.assign(e, clone(patch)); this.save(); }
  }
  async deleteLifeEvents(lifeId: string) { this.dropEvents(lifeId); this.save(); }

  async createPurchase(p: Omit<PurchaseRecord, "id" | "created_at">) {
    if (Object.values(this.s.purchases).some((x) => x.provider_session_id === p.provider_session_id)) {
      throw new Error("duplicate provider_session_id");
    }
    const r: PurchaseRecord = { ...p, id: randomUUID(), created_at: now() };
    this.s.purchases[r.id] = r; this.save(); return clone(r);
  }
  async getPurchaseBySession(sessionId: string) {
    const p = Object.values(this.s.purchases).find((x) => x.provider_session_id === sessionId);
    return p ? clone(p) : null;
  }
  async listPurchasesByLife(lifeId: string) {
    return Object.values(this.s.purchases).filter((x) => x.life_id === lifeId)
      .sort((a, b) => a.created_at.localeCompare(b.created_at)).map(clone);
  }
  async markPurchasePaid(sessionId: string, paymentId: string | null) {
    const p = Object.values(this.s.purchases).find((x) => x.provider_session_id === sessionId);
    if (!p || p.status !== "pending") return null;
    p.status = "paid"; p.provider_payment_id = paymentId; this.save(); return clone(p);
  }
  async setPurchaseStatus(sessionId: string, status: PurchaseRecord["status"]) {
    const p = Object.values(this.s.purchases).find((x) => x.provider_session_id === sessionId);
    if (p) { p.status = status; this.save(); }
  }

  async listSubscriptionsByUser(userId: string) {
    return Object.values(this.s.subscriptions).filter((x) => x.user_id === userId)
      .sort((a, b) => b.created_at.localeCompare(a.created_at)).map(clone);
  }
  async getSubscriptionByProviderId(id: string) {
    const x = Object.values(this.s.subscriptions).find((r) => r.provider_subscription_id === id);
    return x ? clone(x) : null;
  }
  async upsertSubscription(snap: SubscriptionSnapshot & { user_id: string }) {
    const existing = Object.values(this.s.subscriptions).find((r) => r.provider_subscription_id === snap.provider_subscription_id);
    const t = now();
    if (existing) {
      Object.assign(existing, snap, { updated_at: t });
      this.save(); return clone(existing);
    }
    const r: SubscriptionRecord = { ...snap, id: randomUUID(), dossiers_used: 0, dossiers_period_start: null, created_at: t, updated_at: t };
    this.s.subscriptions[r.id] = r; this.save(); return clone(r);
  }
  async consumePlusDossier(subscriptionId: string, windowStart: string, limit: number) {
    const x = this.s.subscriptions[subscriptionId];
    if (!x) return false;
    const same = x.dossiers_period_start === windowStart;
    if (same && x.dossiers_used >= limit) return false;
    x.dossiers_used = same ? x.dossiers_used + 1 : 1;
    x.dossiers_period_start = windowStart; x.updated_at = now(); this.save(); return true;
  }

  async logGeneration(log: Omit<GenerationLogRecord, "id" | "created_at">) {
    this.s.logs.push({ ...log, id: randomUUID(), created_at: now() });
    if (this.s.logs.length > 5000) this.s.logs.splice(0, this.s.logs.length - 5000);
    this.save();
  }
  async sumGenerationCostSince(iso: string, types?: GenerationLogRecord["generation_type"][]) {
    return this.s.logs
      .filter((l) => l.created_at >= iso && (!types || types.includes(l.generation_type)))
      .reduce((a, l) => a + l.estimated_cost_usd, 0);
  }

  async countGenerationsSince(userId: string, type: GenerationLogRecord["generation_type"], iso: string) {
    return this.s.logs.filter((l) => l.user_id === userId && l.generation_type === type && l.status === "success" && l.created_at >= iso).length;
  }
  async getUniverseOverrides() { return clone(this.s.universes); }
  async setUniverseActive(id: string, active: boolean) { this.s.universes[id] = { active }; this.save(); }

  async putPhoto(p: string, data: Buffer, contentType: string) {
    this.s.blobs[`photos/${p}`] = { data: data.toString("base64"), contentType }; this.save();
  }
  async getPhoto(p: string) {
    const b = this.s.blobs[`photos/${p}`];
    return b ? { data: Buffer.from(b.data, "base64"), contentType: b.contentType } : null;
  }
  async getPhotoUrl() { return null; }
  async deletePhoto(p: string) { delete this.s.blobs[`photos/${p}`]; this.save(); }
  async putPortrait(p: string, data: Buffer, contentType: string) {
    this.s.blobs[`portraits/${p}`] = { data: data.toString("base64"), contentType }; this.save();
    return `/api/media/portraits/${encodeURIComponent(p)}`;
  }
  /** Memory-store only: serves portraits written by putPortrait. */
  async getPortrait(p: string) {
    const b = this.s.blobs[`portraits/${p}`];
    return b ? { data: Buffer.from(b.data, "base64"), contentType: b.contentType } : null;
  }

  async adminStats(): Promise<AdminStats> {
    const users = Object.values(this.s.users).filter((u) => u.account_status === "active");
    const lives = Object.values(this.s.lives);
    const purchases = Object.values(this.s.purchases);
    const paid = purchases.filter((p) => p.status === "paid");
    const revenueByCurrency: Record<string, number> = {};
    for (const p of paid) if (p.provider !== "credit") revenueByCurrency[p.currency] = (revenueByCurrency[p.currency] ?? 0) + p.amount;
    const livesByUniverse: Record<string, number> = {};
    for (const l of lives) livesByUniverse[l.universe_id] = (livesByUniverse[l.universe_id] ?? 0) + 1;
    const today = new Date(); today.setUTCHours(0, 0, 0, 0);
    return {
      users: users.length,
      usersWithEmail: users.filter((u) => u.email).length,
      lives: lives.length,
      premiumLives: lives.filter((l) => l.premium_status === "ready").length,
      purchasesPaid: paid.length,
      revenueByCurrency,
      ...subscriptionStats(Object.values(this.s.subscriptions)),
      aiCostUsdTotal: this.s.logs.reduce((a, l) => a + l.estimated_cost_usd, 0),
      aiCostUsdToday: await this.sumGenerationCostSince(today.toISOString()),
      generationErrors: this.s.logs.filter((l) => l.status === "error").length,
      livesByUniverse,
      recentPurchases: [...purchases].sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 20).map(clone),
      recentLogs: [...this.s.logs].reverse().slice(0, 30).map(clone),
    };
  }
}

export function subscriptionStats(subs: Pick<SubscriptionRecord, "plan" | "status" | "current_period_end">[]) {
  const active = subs.filter((x) => isSubscriptionActive(x));
  const mrrByCurrency: Record<string, number> = {};
  for (const x of active) {
    const plan = PLANS[x.plan];
    if (!plan) continue;
    mrrByCurrency[plan.currency] = (mrrByCurrency[plan.currency] ?? 0) + Math.round(plan.interval === "year" ? plan.amount / 12 : plan.amount);
  }
  return { activeSubscribers: active.length, mrrByCurrency };
}

/** Structural check (class identity can differ across server bundles in dev). */
export function hasPortraitStore(repo: unknown): repo is Pick<MemoryRepository, "getPortrait"> {
  return typeof (repo as { getPortrait?: unknown })?.getPortrait === "function";
}
