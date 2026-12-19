import { z } from "zod";
import type { PremiumDossier } from "../schemas";
import type { Universe } from "../universes";

/**
 * Interactive lives: a life is played as a short series of chapters, each a
 * scene with three choices. The story ends with an epilogue ("legacy") after
 * the last chapter's choice. Pure rules live here; I/O lives in services/story.
 */

export const STORY_CHAPTERS = 8;
export const MAX_BONDS = 6;
export const STAT_MIN = 0;
export const STAT_MAX = 100;
export const STAT_START = 50;
export const MAX_STAT_DELTA = 15;
export const MAX_BOND_DELTA = 30;
export const CUSTOM_ACTION_MAX = 200;

/** Life stages, by chapter. */
export function stageFor(chapter: number): string {
  if (chapter <= 2) return "Beginnings";
  if (chapter <= 4) return "Ascent";
  if (chapter <= 6) return "Crisis";
  if (chapter === 7) return "Reckoning";
  return "Legacy";
}

export interface Bond { name: string; role: string; bond: number }

export interface StoryEnding { title: string; epilogue: string; legacy: string }

export interface StoryState {
  v: 1;
  status: "playing" | "ended";
  stats: Record<string, number>;
  bonds: Bond[];
  ending: StoryEnding | null;
}

/** Per-chapter metadata, stored in life_events.state_changes. */
export interface ChapterMeta {
  chapter: number;
  title: string;
  stage: string;
  age: number;
  /** Filled in once a choice is resolved. */
  recap?: string;
  statChanges?: Record<string, number>;
  bondChanges?: { name: string; delta: number }[];
  custom?: boolean;
}

export function initialState(universe: Universe, dossier: PremiumDossier | null): StoryState {
  const stats = Object.fromEntries(universe.stats.map((s) => [s.key, STAT_START]));
  const bonds = (dossier?.relationships ?? []).slice(0, 4).map((r) => ({ name: r.name, role: r.role, bond: /rival|enemy/i.test(r.role) ? -20 : 20 }));
  return { v: 1, status: "playing", stats, bonds, ending: null };
}

/** Reads the story state out of a life's current_state, if one has started. */
export function readState(currentState: Record<string, unknown>): StoryState | null {
  const s = currentState?.story as StoryState | undefined;
  return s && s.v === 1 ? s : null;
}

const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, Math.round(n)));

/** Applies the model's proposed changes within the game's limits. Returns the new state and what actually changed. */
export function applyChanges(
  state: StoryState,
  universe: Universe,
  changes: { statChanges: { stat: string; delta: number }[]; bondChanges: { name: string; role: string; delta: number }[] },
): { state: StoryState; statChanges: Record<string, number>; bondChanges: { name: string; delta: number }[] } {
  const next: StoryState = structuredClone(state);
  const statChanges: Record<string, number> = {};
  const keys = new Set(universe.stats.map((s) => s.key));
  for (const c of changes.statChanges) {
    const key = c.stat.trim().toLowerCase();
    if (!keys.has(key) || key in statChanges) continue;
    const before = next.stats[key] ?? STAT_START;
    const after = clamp(before + clamp(c.delta, -MAX_STAT_DELTA, MAX_STAT_DELTA), STAT_MIN, STAT_MAX);
    next.stats[key] = after;
    if (after !== before) statChanges[key] = after - before;
  }
  const bondChanges: { name: string; delta: number }[] = [];
  for (const c of changes.bondChanges.slice(0, 3)) {
    const name = c.name.trim().slice(0, 60);
    if (name.length < 2) continue;
    const delta = clamp(c.delta, -MAX_BOND_DELTA, MAX_BOND_DELTA);
    const existing = next.bonds.find((b) => b.name.toLowerCase() === name.toLowerCase());
    if (existing) {
      const before = existing.bond;
      existing.bond = clamp(before + delta, -100, 100);
      if (existing.bond !== before) bondChanges.push({ name: existing.name, delta: existing.bond - before });
    } else if (next.bonds.length < MAX_BONDS) {
      next.bonds.push({ name, role: (c.role || "Acquaintance").trim().slice(0, 60), bond: clamp(delta, -100, 100) });
      bondChanges.push({ name, delta });
    }
  }
  return { state: next, statChanges, bondChanges };
}

/* ------------------------------------------------------------------ */
/* Model output                                                        */
/* ------------------------------------------------------------------ */

/** What the model is asked to produce for one turn. */
export const ChapterAiSchema = z.object({
  /** One sentence: what was chosen in the previous chapter and what came of it ("" for chapter one). */
  previousRecap: z.string(),
  /** The immediate consequence of the choice just made ("" for chapter one). */
  outcome: z.string(),
  statChanges: z.array(z.object({ stat: z.string(), delta: z.number() })),
  bondChanges: z.array(z.object({ name: z.string(), role: z.string(), delta: z.number() })),
  /** The next chapter; null when the story has ended. */
  chapter: z.object({
    title: z.string(),
    age: z.number(),
    text: z.string(),
    choices: z.array(z.string()),
  }).nullable(),
  /** The epilogue; only after the final chapter's choice. */
  ending: z.object({ title: z.string(), epilogue: z.string(), legacy: z.string() }).nullable(),
});
export type ChapterAi = z.infer<typeof ChapterAiSchema>;

export class StoryOutputError extends Error {
  constructor(message: string) { super(message); this.name = "StoryOutputError"; }
}

const tidy = (s: string, max: number) => s.replace(/\s+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim().slice(0, max);

export interface ValidChapterTurn {
  previousRecap: string;
  outcome: string;
  statChanges: { stat: string; delta: number }[];
  bondChanges: { name: string; role: string; delta: number }[];
  chapter: { title: string; age: number; text: string; choices: [string, string, string] } | null;
  ending: StoryEnding | null;
}

/** Strict app-level validation of one turn. `final` = this turn resolves the last chapter. */
export function validateChapterTurn(raw: unknown, opts: { first: boolean; final: boolean }): ValidChapterTurn {
  const parsed = ChapterAiSchema.safeParse(raw);
  if (!parsed.success) throw new StoryOutputError("Chapter output did not match the schema");
  const d = parsed.data;
  const outcome = tidy(d.outcome, 1400);
  if (!opts.first && outcome.length < 40) throw new StoryOutputError("Missing outcome");
  const base = {
    previousRecap: tidy(d.previousRecap, 300),
    outcome: opts.first ? "" : outcome,
    statChanges: d.statChanges.slice(0, 6).filter((c) => Number.isFinite(c.delta)),
    bondChanges: d.bondChanges.slice(0, 4).filter((c) => Number.isFinite(c.delta)),
  };
  if (opts.final) {
    const e = d.ending;
    if (!e || e.epilogue.trim().length < 200 || e.title.trim().length < 3) throw new StoryOutputError("Missing ending");
    return { ...base, chapter: null, ending: { title: tidy(e.title, 100), epilogue: tidy(e.epilogue, 2600), legacy: tidy(e.legacy, 240) } };
  }
  const c = d.chapter;
  if (!c) throw new StoryOutputError("Missing chapter");
  const text = tidy(c.text, 2600);
  const choices = c.choices.map((x) => tidy(x, 160)).filter((x) => x.length >= 3);
  if (text.length < 300 || choices.length < 3 || c.title.trim().length < 2) throw new StoryOutputError("Chapter too short or missing choices");
  return {
    ...base,
    chapter: {
      title: tidy(c.title, 90),
      age: Number.isFinite(c.age) ? Math.round(c.age) : 0,
      text,
      choices: [choices[0], choices[1], choices[2]],
    },
    ending: null,
  };
}
