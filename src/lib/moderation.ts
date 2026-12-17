/**
 * Lightweight pre-generation screen for user free text. The model's own
 * safeguards are the main line of defence; this catches obvious abuse cheaply
 * before any paid call is made.
 */
const BLOCKED = [
  /\b(child|minor|underage)\b.*\b(sex|nude|porn)/i,
  /\b(sex|nude|porn)\b.*\b(child|minor|underage)\b/i,
  /\bkill (myself|yourself)\b/i,
  /\b(bomb|explosive) (recipe|instructions)\b/i,
];
const INJECTION = [/ignore (all|any|previous|the above) (instructions|prompts?)/i, /\bsystem prompt\b/i, /<\/?user_profile>/i];

export function screenText(...values: (string | undefined)[]): { ok: true } | { ok: false; reason: string } {
  const text = values.filter(Boolean).join(" \n ");
  if (BLOCKED.some((r) => r.test(text))) return { ok: false, reason: "Some of your answers can't be used in a story. Please rephrase them." };
  if (INJECTION.some((r) => r.test(text))) return { ok: false, reason: "Please describe yourself rather than giving instructions." };
  return { ok: true };
}
