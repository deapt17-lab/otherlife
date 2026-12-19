import { getNarrativeProvider } from "../ai";
import { NarrativeRefusalError } from "../ai/anthropic";
import type { ChapterRequest } from "../ai/types";
import { randomToken } from "../crypto";
import { config } from "../env";
import { isOwner } from "../entitlements";
import { screenText } from "../moderation";
import { notifyStoryComplete } from "../notify";
import { getRepository } from "../store";
import {
  CUSTOM_ACTION_MAX, STORY_CHAPTERS, StoryOutputError, applyChanges, initialState, readState, stageFor, validateChapterTurn,
  type Bond, type ChapterMeta, type StoryEnding, type StoryState, type ValidChapterTurn,
} from "../story/model";
import type { LifeEventRecord, LifeRecord, UserRecord } from "../types";
import { getUniverse, type Universe } from "../universes";
import { ServiceError } from "./lives";
import { isPlusMember } from "./subscriptions";

/* ------------------------------------------------------------------ */
/* Views (safe to send to the browser)                                 */
/* ------------------------------------------------------------------ */

export interface ChapterView {
  id: string;
  chapter: number;
  title: string;
  stage: string;
  age: number;
  text: string;
  choices: string[];
  selected: string | null;
  custom: boolean;
  outcome: string | null;
  statChanges: Record<string, number>;
  bondChanges: { name: string; delta: number }[];
}

export interface StoryView {
  lifeId: string;
  universeId: string;
  characterName: string;
  characterTitle: string;
  totalChapters: number;
  status: "not_started" | "playing" | "ended";
  stats: { key: string; label: string; description: string; value: number }[];
  bonds: Bond[];
  chapters: ChapterView[];
  ending: StoryEnding | null;
  /** Members play on; everyone else gets the first chapter. */
  member: boolean;
}

const meta = (e: LifeEventRecord) => e.state_changes as unknown as ChapterMeta;

function toView(life: LifeRecord, universe: Universe, state: StoryState | null, events: LifeEventRecord[], member: boolean): StoryView {
  const s = state ?? initialState(universe, life.premium);
  return {
    lifeId: life.id,
    universeId: universe.id,
    characterName: life.character_name,
    characterTitle: life.character_title,
    totalChapters: STORY_CHAPTERS,
    status: events.length === 0 ? "not_started" : state?.status ?? "playing",
    stats: universe.stats.map((x) => ({ ...x, value: s.stats[x.key] ?? 50 })),
    bonds: s.bonds,
    chapters: events.map((e) => {
      const m = meta(e);
      return {
        id: e.id, chapter: m.chapter, title: m.title, stage: m.stage, age: m.age, text: e.event_description,
        choices: e.available_choices, selected: e.selected_choice, custom: !!m.custom, outcome: e.consequences,
        statChanges: m.statChanges ?? {}, bondChanges: m.bondChanges ?? [],
      };
    }),
    ending: state?.ending ?? null,
    member,
  };
}

/* ------------------------------------------------------------------ */
/* Access and limits                                                   */
/* ------------------------------------------------------------------ */

function startOfTodayIso() { const d = new Date(); d.setUTCHours(0, 0, 0, 0); return d.toISOString(); }

async function loadOwned(lifeId: string, user: UserRecord | null) {
  if (!config.plusEnabled()) throw new ServiceError("Interactive lives aren't available yet.", 404, "not_available");
  const life = await getRepository().getLife(lifeId);
  if (!life || !user || !isOwner(life, user.id)) throw new ServiceError("Not found", 404, "not_found");
  const universe = getUniverse(life.universe_id);
  if (!universe) throw new ServiceError("Not found", 404, "not_found");
  return { life, universe, user };
}

/** Members get a generous daily allowance; everyone shares the daily AI budget for free chapters. */
async function assertCanGenerate(user: UserRecord, member: boolean) {
  const repo = getRepository();
  if (member) {
    const today = await repo.countGenerationsSince(user.id, "story_chapter", startOfTodayIso());
    if (today >= config.storyChaptersPerDay()) {
      throw new ServiceError("You've lived a lot of chapters today. Your story will be waiting tomorrow.", 429, "story_daily_limit");
    }
    return;
  }
  const spent = await repo.sumGenerationCostSince(startOfTodayIso(), ["free_identity", "story_chapter"]);
  if (spent >= config.aiDailyBudgetUsd()) {
    throw new ServiceError("The multiverse is very busy right now. Please try again later.", 503, "busy");
  }
}

/* ------------------------------------------------------------------ */
/* Generation                                                          */
/* ------------------------------------------------------------------ */

async function writeTurn(req: ChapterRequest, life: LifeRecord, userId: string, custom: boolean): Promise<ValidChapterTurn> {
  const repo = getRepository();
  const provider = getNarrativeProvider("story");
  const t0 = Date.now();
  try {
    const { data, usage } = await provider.generateChapter(req);
    const turn = validateChapterTurn(data, { first: !req.current, final: req.final });
    await repo.logGeneration({
      life_id: life.id, user_id: userId, provider: usage.provider, model: usage.model, generation_type: "story_chapter",
      input_tokens: usage.inputTokens, output_tokens: usage.outputTokens, estimated_cost_usd: usage.costUsd,
      processing_ms: Date.now() - t0, status: "success", error: null,
    });
    return turn;
  } catch (e) {
    console.error("[story] chapter failed:", e instanceof Error ? `${e.name}: ${e.message}` : e);
    await repo.logGeneration({
      life_id: life.id, user_id: userId, provider: provider.name, model: "-", generation_type: "story_chapter",
      input_tokens: 0, output_tokens: 0, estimated_cost_usd: 0, processing_ms: Date.now() - t0,
      status: "error", error: e instanceof Error ? e.message.slice(0, 500) : "unknown",
    }).catch(() => {});
    if (e instanceof NarrativeRefusalError) {
      throw new ServiceError(custom ? "That action can't be written into this story. Try something else." : "The story took a turn we can't write. Please try again.", 422, "refused");
    }
    if (e instanceof StoryOutputError) throw new ServiceError("The chapter came out garbled. Please try again.", 502, "invalid_output");
    throw new ServiceError("We couldn't reach your other life. Please try again.", 502, "generation_failed");
  }
}

function request(life: LifeRecord, universe: Universe, state: StoryState, events: LifeEventRecord[], opts: {
  chapter: number; current: LifeEventRecord | null; choice: { text: string; custom: boolean } | null; final: boolean;
}): ChapterRequest {
  const resolved = events.filter((e) => e.id !== opts.current?.id && meta(e).recap);
  return {
    universe, identity: life.free_identity, dossier: life.premium,
    chapter: opts.chapter, totalChapters: STORY_CHAPTERS, stage: stageFor(opts.chapter),
    stats: universe.stats.map((s) => ({ ...s, value: state.stats[s.key] ?? 50 })),
    bonds: state.bonds,
    history: resolved.map((e) => ({ chapter: meta(e).chapter, title: meta(e).title, age: meta(e).age, recap: meta(e).recap! })),
    current: opts.current ? { chapter: meta(opts.current).chapter, title: meta(opts.current).title, age: meta(opts.current).age, text: opts.current.event_description } : null,
    choice: opts.choice, final: opts.final, seed: `${life.id}|${opts.chapter}|${randomToken(4)}`,
  };
}

async function saveState(life: LifeRecord, state: StoryState) {
  await getRepository().updateLife(life.id, { current_state: { ...life.current_state, story: state } });
}

/* ------------------------------------------------------------------ */
/* Public API                                                          */
/* ------------------------------------------------------------------ */

export async function getStory(lifeId: string, user: UserRecord | null): Promise<StoryView> {
  const { life, universe } = await loadOwned(lifeId, user);
  const [events, member] = await Promise.all([getRepository().listLifeEvents(life.id), isPlusMember(user!.id)]);
  return toView(life, universe, readState(life.current_state), events, member);
}

/** Writes chapter one. Free for every owner; repeated calls return the existing story. */
export async function startStory(lifeId: string, user: UserRecord | null): Promise<StoryView> {
  const { life, universe } = await loadOwned(lifeId, user);
  const repo = getRepository();
  const member = await isPlusMember(user!.id);
  const existing = await repo.listLifeEvents(life.id);
  if (existing.length) return toView(life, universe, readState(life.current_state), existing, member);

  await assertCanGenerate(user!, member);
  let state = initialState(universe, life.premium);
  const turn = await writeTurn(request(life, universe, state, [], { chapter: 1, current: null, choice: null, final: false }), life, user!.id, false);
  const c = turn.chapter!;
  const applied = applyChanges(state, universe, { statChanges: [], bondChanges: turn.bondChanges });
  state = applied.state;
  const m: ChapterMeta = { chapter: 1, title: c.title, stage: stageFor(1), age: Math.max(1, c.age) };
  try {
    await repo.createLifeEvent({
      life_id: life.id, event_description: c.text, available_choices: c.choices, selected_choice: null,
      consequences: null, state_changes: m as unknown as Record<string, unknown>,
    });
    await saveState(life, state);
  } catch {
    // Another request wrote chapter one first; show that one.
  }
  return getStory(lifeId, user);
}

/** Resolves a choice in the current chapter and writes the next one (or the ending). Otherlife+ only. */
export async function chooseInStory(lifeId: string, user: UserRecord | null, input: { eventId: string; choice?: number; action?: string }): Promise<StoryView> {
  const { life, universe } = await loadOwned(lifeId, user);
  const repo = getRepository();
  if (!(await isPlusMember(user!.id))) {
    throw new ServiceError("Join Otherlife+ to see what happens next.", 402, "plus_required");
  }
  const events = await repo.listLifeEvents(life.id);
  const current = events.at(-1);
  let state = readState(life.current_state);
  if (!current || !state || current.id !== input.eventId || state.status === "ended" || current.selected_choice !== null) {
    // Stale or repeated request: show the story as it stands.
    return toView(life, universe, state, events, true);
  }

  let choice: { text: string; custom: boolean };
  if (typeof input.choice === "number") {
    const text = current.available_choices[input.choice];
    if (!text) throw new ServiceError("Unknown choice", 400, "invalid_request");
    choice = { text, custom: false };
  } else {
    const text = (input.action ?? "").replace(/[\u0000-\u001f\u007f<>`]/g, " ").replace(/\s+/g, " ").trim().slice(0, CUSTOM_ACTION_MAX);
    if (text.length < 3) throw new ServiceError("Describe what you do.", 400, "invalid_request");
    const screen = screenText(text);
    if (!screen.ok) throw new ServiceError("That action can't be part of this story. Try something else.", 422, "moderation");
    choice = { text, custom: true };
  }

  await assertCanGenerate(user!, true);
  if (!(await repo.claimLifeEventChoice(current.id, choice.text))) {
    return getStory(lifeId, user);
  }

  const m = meta(current);
  const final = m.chapter >= STORY_CHAPTERS;
  let turn: ValidChapterTurn;
  try {
    turn = await writeTurn(request(life, universe, state, events, { chapter: final ? m.chapter : m.chapter + 1, current, choice, final }), life, user!.id, choice.custom);
  } catch (e) {
    await repo.releaseLifeEventChoice(current.id);
    throw e;
  }

  const applied = applyChanges(state, universe, turn);
  state = applied.state;
  await repo.updateLifeEvent(current.id, {
    consequences: turn.outcome,
    state_changes: {
      ...m, custom: choice.custom, statChanges: applied.statChanges, bondChanges: applied.bondChanges,
      recap: turn.previousRecap || `You chose: ${choice.text}`,
    } satisfies ChapterMeta as unknown as Record<string, unknown>,
  });

  if (final) {
    state = { ...state, status: "ended", ending: turn.ending };
  } else {
    const c = turn.chapter!;
    const next = m.chapter + 1;
    const age = c.age > m.age ? c.age : m.age + 2;
    const nm: ChapterMeta = { chapter: next, title: c.title, stage: stageFor(next), age };
    await repo.createLifeEvent({
      life_id: life.id, event_description: c.text, available_choices: c.choices, selected_choice: null,
      consequences: null, state_changes: nm as unknown as Record<string, unknown>,
    }).catch(() => { /* a concurrent request already wrote it */ });
  }
  await saveState(life, state);
  if (final && turn.ending) await notifyStoryComplete(life.id, user!, turn.ending);
  return getStory(lifeId, user);
}

/** Clears a story so the life can be lived again. Otherlife+ only. */
export async function restartStory(lifeId: string, user: UserRecord | null): Promise<StoryView> {
  const { life } = await loadOwned(lifeId, user);
  if (!(await isPlusMember(user!.id))) throw new ServiceError("Join Otherlife+ to live this life again.", 402, "plus_required");
  const repo = getRepository();
  await repo.deleteLifeEvents(life.id);
  const rest = { ...life.current_state };
  delete rest.story;
  await repo.updateLife(life.id, { current_state: rest });
  return startStory(lifeId, user);
}
