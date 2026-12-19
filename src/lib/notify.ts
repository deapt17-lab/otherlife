import { sendEmail } from "./email";
import { config } from "./env";
import { getPaymentProvider } from "./payments/provider";
import type { PremiumDossier } from "./schemas";
import { getRepository } from "./store";
import type { ChapterMeta, StoryEnding } from "./story/model";
import { PLUS_DOSSIERS_PER_MONTH } from "./subscriptions/plans";
import type { LifeRecord, UserRecord } from "./types";
import { getUniverse } from "./universes";

/*
 * Transactional emails sent after a purchase or a finished story. Sending is
 * best effort: a failed email is logged and never breaks the purchase or the
 * story itself, which are always available on the site.
 */

export function esc(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

const C = { bg: "#080B14", card: "#11152A", text: "#E9E9F0", muted: "#A5A5BE", accent: "#B7A1ED", button: "#7954BC" };
const SERIF = "Georgia,'Times New Roman',serif";
const SANS = "Helvetica,Arial,sans-serif";

function layout(inner: string): string {
  return `<div style="background:${C.bg};color:${C.text};font-family:${SANS};padding:32px 16px">
<div style="max-width:600px;margin:0 auto">
<p style="letter-spacing:6px;color:${C.accent};font-size:12px;text-align:center;margin:0 0 24px">OTHERLIFE</p>
${inner}
<p style="color:#777;font-size:12px;text-align:center;margin-top:32px">Otherlife is fictional entertainment, not a prediction or assessment.<br><a href="${config.appUrl()}" style="color:#999">${esc(config.appUrl().replace(/^https?:\/\//, ""))}</a></p>
</div></div>`;
}

const h2 = (t: string) => `<h2 style="font-family:${SERIF};font-weight:normal;font-size:24px;color:${C.text};margin:28px 0 10px">${esc(t)}</h2>`;
const eyebrow = (t: string) => `<p style="letter-spacing:3px;text-transform:uppercase;color:${C.accent};font-size:11px;margin:28px 0 8px">${esc(t)}</p>`;
const para = (t: string) => `<p style="font-size:16px;line-height:1.65;color:${C.text};margin:0 0 14px">${esc(t)}</p>`;
const small = (t: string) => `<p style="font-size:14px;line-height:1.6;color:${C.muted};margin:0 0 10px">${esc(t)}</p>`;
const button = (href: string, label: string) =>
  `<p style="text-align:center;margin:28px 0"><a href="${esc(href)}" style="display:inline-block;background:${C.button};color:#fff;padding:14px 28px;border-radius:999px;text-decoration:none;font-weight:bold">${esc(label)}</a></p>`;
const card = (inner: string) => `<div style="background:${C.card};border:1px solid #2A2850;border-radius:16px;padding:16px 18px;margin:0 0 12px">${inner}</div>`;

/** Absolute, email-safe portrait URL (email clients don't show SVG or relative links). */
function portraitFor(url: string | null): string | null {
  if (!url || /\.svg($|\?)/i.test(url)) return null;
  const abs = url.startsWith("/") ? `${config.appUrl()}${url}` : url;
  return /^https:\/\//.test(abs) ? abs : null;
}

/* ------------------------------------------------------------------ */
/* Templates                                                           */
/* ------------------------------------------------------------------ */

export function dossierEmail(life: Pick<LifeRecord, "id" | "universe_id" | "character_name" | "character_title" | "portrait_url">, d: PremiumDossier, opts: { plusEnabled: boolean }) {
  const universe = getUniverse(life.universe_id);
  const link = `${config.appUrl()}/life/${life.id}`;
  const portrait = portraitFor(life.portrait_url);
  const parts: string[] = [];
  if (portrait) parts.push(`<img src="${esc(portrait)}" alt="Portrait of ${esc(life.character_name)}" width="600" style="width:100%;max-width:600px;border-radius:20px;display:block">`);
  parts.push(`<p style="letter-spacing:3px;text-transform:uppercase;color:${C.accent};font-size:11px;margin:24px 0 6px;text-align:center">${esc(universe?.name ?? "")}</p>`);
  parts.push(`<h1 style="font-family:${SERIF};font-weight:normal;font-size:36px;line-height:1.1;text-align:center;margin:0">${esc(life.character_title)}</h1>`);
  parts.push(`<p style="text-align:center;color:${C.muted};font-size:18px;margin:8px 0 0">${esc(life.character_name)}</p>`);
  parts.push(button(link, "Open your dossier"));

  parts.push(eyebrow("Biography"));
  d.fullBiography.forEach((p) => parts.push(para(p)));
  parts.push(eyebrow("Personality"), para(d.personality));
  parts.push(small(`Strengths: ${d.strengths.join(" · ")}`), small(`Flaws: ${d.flaws.join(" · ")}`), small(`Driven by: ${d.motivations.join(" · ")}`));

  parts.push(eyebrow("Timeline"));
  d.timeline.forEach((t) => parts.push(card(`<p style="color:${C.accent};font-size:13px;margin:0 0 4px">Age ${t.age} · ${esc(t.year)}</p><p style="font-size:16px;font-weight:bold;margin:0 0 6px">${esc(t.title)}</p><p style="color:${C.muted};font-size:14px;line-height:1.55;margin:0">${esc(t.description)}</p>`)));

  parts.push(eyebrow("Relationships"));
  d.relationships.forEach((r) => parts.push(card(`<p style="font-size:16px;font-weight:bold;margin:0 0 2px">${esc(r.name)}</p><p style="color:${C.accent};font-size:13px;margin:0 0 6px">${esc(r.role)}</p><p style="color:${C.muted};font-size:14px;line-height:1.55;margin:0">${esc(r.description)}</p>`)));

  parts.push(eyebrow("Defining decisions"));
  d.definingDecisions.forEach((x) => parts.push(card(`<p style="font-size:16px;font-weight:bold;margin:0 0 6px">${esc(x.title)}</p><p style="color:${C.muted};font-size:14px;line-height:1.55;margin:0 0 6px">${esc(x.description)}</p><p style="color:${C.text};font-size:14px;line-height:1.55;margin:0"><em>${esc(x.consequence)}</em></p>`)));

  parts.push(eyebrow("Internal conflict"), para(d.internalConflict));
  parts.push(eyebrow("Philosophy of life"), `<p style="font-family:${SERIF};font-style:italic;font-size:20px;line-height:1.5;margin:0 0 14px">${esc(d.lifePhilosophy)}</p>`);
  parts.push(eyebrow("Reflection"), para(d.philosophicalReflection));

  if (opts.plusEnabled) {
    parts.push(h2("Now live this life"));
    parts.push(small("Step inside the story and make their choices yourself, chapter by chapter. The first chapter is free."));
    parts.push(button(`${link}/play`, "Live this life"));
  } else {
    parts.push(button(link, "Open your dossier"));
  }
  return {
    subject: `Your complete dossier: ${life.character_title}`,
    html: layout(parts.join("\n")),
  };
}

export function plusWelcomeEmail() {
  const app = config.appUrl();
  const inner = [
    `<h1 style="font-family:${SERIF};font-weight:normal;font-size:34px;text-align:center;margin:0">Welcome to Otherlife+</h1>`,
    `<p style="text-align:center;color:${C.muted};font-size:16px;margin:10px 0 24px">Every life you never lived is now yours to step into.</p>`,
    card(`<p style="font-size:16px;font-weight:bold;margin:0 0 6px">Live your other lives</p><p style="color:${C.muted};font-size:14px;line-height:1.55;margin:0">Open any of your lives and tap <strong>Live this life</strong>. Make their choices yourself — every decision shapes the next chapter, the people around you and how the story ends. When a story ends, we'll email you the whole thing.</p>`),
    card(`<p style="font-size:16px;font-weight:bold;margin:0 0 6px">${PLUS_DOSSIERS_PER_MONTH} complete dossiers every month</p><p style="color:${C.muted};font-size:14px;line-height:1.55;margin:0">Unlock the full biography, portrait, timeline, relationships and reflection of any life. Each dossier is emailed to you when it's ready.</p>`),
    card(`<p style="font-size:16px;font-weight:bold;margin:0 0 6px">Cancel anytime</p><p style="color:${C.muted};font-size:14px;line-height:1.55;margin:0">Manage or cancel your membership from My lives → Manage billing. You keep access until the end of the period you've paid for.</p>`),
    button(`${app}/dashboard`, "Go to my lives"),
    `<p style="text-align:center;margin:0"><a href="${app}/universes" style="color:${C.accent}">Or discover a new life →</a></p>`,
  ];
  return { subject: "Welcome to Otherlife+", html: layout(inner.join("\n")) };
}

export interface StoryChapterForEmail { chapter: number; title: string; age: number; text: string; choice: string | null; outcome: string | null }

export function storyEmail(life: Pick<LifeRecord, "id" | "universe_id" | "character_name" | "character_title">, chapters: StoryChapterForEmail[], ending: StoryEnding) {
  const universe = getUniverse(life.universe_id);
  const link = `${config.appUrl()}/life/${life.id}/play`;
  const parts: string[] = [
    `<p style="letter-spacing:3px;text-transform:uppercase;color:${C.accent};font-size:11px;margin:0 0 6px;text-align:center">${esc(universe?.name ?? "")} · The complete story</p>`,
    `<h1 style="font-family:${SERIF};font-weight:normal;font-size:34px;line-height:1.15;text-align:center;margin:0">${esc(ending.title)}</h1>`,
    `<p style="text-align:center;color:${C.muted};font-size:16px;margin:8px 0 0">The life of ${esc(life.character_name)}, ${esc(life.character_title)}</p>`,
  ];
  for (const c of chapters) {
    parts.push(eyebrow(`Chapter ${c.chapter} · Age ${c.age}`));
    parts.push(`<h2 style="font-family:${SERIF};font-weight:normal;font-size:24px;margin:0 0 12px">${esc(c.title)}</h2>`);
    c.text.split(/\n\n+/).filter(Boolean).forEach((p) => parts.push(para(p)));
    if (c.choice) parts.push(card(`<p style="color:${C.accent};font-size:13px;margin:0 0 4px">You chose</p><p style="font-size:15px;margin:0">${esc(c.choice)}</p>${c.outcome ? `<p style="color:${C.muted};font-size:14px;line-height:1.55;margin:8px 0 0">${esc(c.outcome)}</p>` : ""}`));
  }
  parts.push(eyebrow("Epilogue"));
  ending.epilogue.split(/\n\n+/).filter(Boolean).forEach((p) => parts.push(para(p)));
  parts.push(eyebrow("Legacy"), `<p style="font-family:${SERIF};font-style:italic;font-size:20px;line-height:1.5;margin:0 0 14px">${esc(ending.legacy)}</p>`);
  parts.push(button(link, "Live this life again"));
  return { subject: `Your story is complete: ${ending.title}`, html: layout(parts.join("\n")) };
}

/* ------------------------------------------------------------------ */
/* Senders                                                             */
/* ------------------------------------------------------------------ */

async function safeSend(kind: string, to: string | null, msg: { subject: string; html: string }) {
  if (!to) return;
  try {
    await sendEmail({ to, ...msg });
  } catch (e) {
    console.error(`[notify] ${kind} email failed`, e instanceof Error ? e.message : e);
  }
}

/** Where to send a life's dossier: the owner's confirmed email, else the email they paid with. */
async function dossierRecipient(life: LifeRecord): Promise<string | null> {
  const repo = getRepository();
  const owner = await repo.getUser(life.user_id);
  if (owner?.email) return owner.email;
  try {
    const purchases = await repo.listPurchasesByLife(life.id);
    const paid = purchases.filter((p) => p.status === "paid" && (p.provider === "stripe" || p.provider === "mock"));
    for (const p of paid.reverse()) {
      const s = await getPaymentProvider().retrieveSession(p.provider_session_id);
      if (s?.email) return s.email;
    }
  } catch (e) {
    console.error("[notify] could not look up payment email", e instanceof Error ? e.message : e);
  }
  return null;
}

export async function notifyDossierReady(lifeId: string): Promise<void> {
  try {
    const life = await getRepository().getLife(lifeId);
    if (!life?.premium || life.premium_status !== "ready") return;
    const to = await dossierRecipient(life);
    await safeSend("dossier", to, dossierEmail(life, life.premium, { plusEnabled: config.plusEnabled() }));
  } catch (e) {
    console.error("[notify] dossier email failed", e instanceof Error ? e.message : e);
  }
}

export async function notifyPlusWelcome(userId: string): Promise<void> {
  try {
    const user = await getRepository().getUser(userId);
    await safeSend("welcome", user?.email ?? null, plusWelcomeEmail());
  } catch (e) {
    console.error("[notify] welcome email failed", e instanceof Error ? e.message : e);
  }
}

export async function notifyStoryComplete(lifeId: string, user: Pick<UserRecord, "email">, ending: StoryEnding): Promise<void> {
  try {
    const repo = getRepository();
    const life = await repo.getLife(lifeId);
    if (!life) return;
    const events = await repo.listLifeEvents(lifeId);
    const chapters = events.map((e) => {
      const m = e.state_changes as unknown as ChapterMeta;
      return { chapter: m.chapter, title: m.title, age: m.age, text: e.event_description, choice: e.selected_choice, outcome: e.consequences };
    });
    await safeSend("story", user.email, storyEmail(life, chapters, ending));
  } catch (e) {
    console.error("[notify] story email failed", e instanceof Error ? e.message : e);
  }
}
