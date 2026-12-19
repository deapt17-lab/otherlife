import { createHash } from "node:crypto";
import type { FreeIdentity, ProfileInput } from "../schemas";
import type { Universe } from "../universes";
import type { ChapterRequest, NarrativeContext, NarrativeProvider } from "./types";

/** Deterministic pseudo-random generator seeded from a string. */
export function seededRandom(seed: string) {
  let h = createHash("sha256").update(seed).digest().readUInt32LE(0) || 1;
  const next = () => { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; return ((h >>> 0) % 1_000_000) / 1_000_000; };
  return { next, pick: <T>(arr: readonly T[]): T => arr[Math.floor(next() * arr.length)] };
}

const lower = (s: string) => s.toLowerCase();

function ageBase(range: string): number {
  return { "18-24": 22, "25-34": 30, "35-44": 40, "45-54": 50, "55+": 60 }[range] ?? 30;
}

function buildIdentity(u: Universe, p: ProfileInput, seed: string): FreeIdentity {
  const r = seededRandom(`${seed}|${u.id}|${p.firstName}|${p.interests.join(",")}`);
  const interest = lower(p.interests[0] ?? "knowledge");
  const interest2 = lower(p.interests[1] ?? p.interests[0] ?? "freedom");
  const trait = lower(p.personality[0] ?? r.pick(["curious", "determined", "restless"]));
  const occupation = r.pick(u.mock.occupations);
  const location = r.pick(u.mock.locations);
  const road = p.roadNotTaken?.replace(/\.$/, "");
  const roadLine = road ? ` In another life, ${p.firstName} never took the path of ${lower(road)}. In this one, nothing stood in the way.` : "";
  const driveLine = p.coreDrive ? ` Offered power, freedom, knowledge or love, ${p.firstName} would always choose ${lower(p.coreDrive)} — and this world would test that choice.` : "";
  const ambition = p.ambition ? ` They had always wanted ${p.ambition.replace(/\.$/, "").replace(/^to /i, "to ")}, and in this world that hunger had somewhere to go.` : "";
  const traits = Array.from(new Set([
    ...p.personality.slice(0, 3),
    ...["Strategic", "Ambitious", "Independent", "Philosophically curious", "Resilient", "Observant"].sort(() => r.next() - 0.5),
  ])).slice(0, 5);

  const shortBiography = [
    `Born in ${location}, ${p.firstName} grew up ${trait} and impossible to ignore, drawn to ${interest} long before anyone thought it mattered. While others accepted the life they were handed, ${p.firstName} kept asking what lay beyond it.${roadLine}${ambition}`,
    `That restlessness became a career as a ${lower(occupation)}, and a reputation for seeing what others missed. But a passion for ${interest2} carried a price. The higher ${p.firstName} rose, the more they wondered whether the person they were becoming was the person they had set out to be — and the world was about to force an answer.${driveLine}`,
  ].join("\n\n");

  return {
    characterName: `${p.firstName} ${r.pick(u.mock.surnames)}`,
    characterTitle: r.pick(u.mock.titles),
    year: r.pick(u.mock.years),
    location,
    occupation,
    socialPosition: r.pick(u.mock.positions),
    shortBiography,
    traits,
    motto: r.pick(u.mock.mottos),
    pivotalDecision: u.mock.dilemma,
  };
}

function buildDossier(u: Universe, p: ProfileInput, id: FreeIdentity) {
  const r = seededRandom(`${id.characterName}|premium`);
  const base = ageBase(p.ageRange);
  const first = p.firstName;
  const interest = lower(p.interests[0] ?? "knowledge");
  const companions = ["Livia", "Marcus", "Iris", "Theo", "Noor", "Elias", "Mara", "Julian", "Sena", "Cato"];
  const names = [...companions].sort(() => r.next() - 0.5).slice(0, 4);
  return {
    fullBiography: [
      `${id.characterName} was born into modest circumstances in ${id.location}. Even as a child, ${first} noticed the hidden currents beneath everyday life — who was listened to, who was ignored, and why. A fascination with ${interest} gave those early years their shape, and a quiet conviction that life could be larger than the one on offer.`,
      `By early adulthood, ${first} had found a path as a ${lower(id.occupation)}. The work was demanding and the rivals were many, but ${first} possessed a rare combination of patience and nerve. Mentors noticed. Doors that had been closed for generations began, slowly, to open.`,
      `Success arrived faster than wisdom. With influence came obligations, and with obligations came compromises that ${first} told themselves were temporary. Friends drifted. Enemies multiplied. The motto they lived by — "${id.motto}" — began to sound less like a promise and more like a warning.`,
      `Then came the moment that would define everything. ${id.pivotalDecision.split("?")[0]}? ${first} spent a sleepless night weighing loyalty against ambition, and in the morning made a choice that some would call courage and others betrayal.`,
      `The years that followed were shaped by that decision. ${first} built something lasting — not without cost, and not without regret — and became known as ${id.characterTitle.toLowerCase()}. Those who knew ${first} best said that the real achievement was not power or fame, but remaining recognisably themselves through all of it.`,
    ],
    personality: `${first} is ${id.traits.slice(0, 3).map(lower).join(", ")} — a mind that never stops calculating, paired with a heart that keeps interrupting the calculations. Charming in public and intensely private at home, ${first} trusts slowly and remembers everything.`,
    strengths: id.traits.slice(0, 4),
    flaws: ["Keeps too many secrets", "Struggles to forgive", "Mistakes control for safety"],
    motivations: [
      p.motivation || "To matter in a world that forgets most people",
      p.ambition || `To master ${interest}`,
      "To protect the few people who know the real them",
    ],
    relationships: [
      { name: names[0], role: "Mentor", description: `Saw ${first}'s potential before anyone else and opened the first door — at a price that was only revealed later.` },
      { name: names[1], role: "Closest ally", description: `Loyal through every reversal of fortune, and the person at the centre of ${first}'s defining decision.` },
      { name: names[2], role: "Rival", description: `Brilliant, relentless and in many ways a mirror; their rivalry pushed both of them further than either would admit.` },
      { name: names[3], role: "Great love", description: `The one person who never cared about ${first}'s status, and therefore the only one who truly saw them.` },
    ],
    timeline: [
      { age: 8, year: "Childhood", title: "The first question", description: `A chance encounter awakens a lifelong fascination with ${interest}.` },
      { age: 17, year: "Youth", title: "Leaving home", description: `${first} leaves everything familiar to pursue a larger life.` },
      { age: Math.max(22, base - 8), year: "Early career", title: "A mentor's offer", description: `${names[0]} offers an apprenticeship that changes everything.` },
      { age: Math.max(26, base - 3), year: "Rise", title: "First triumph", description: `A bold gamble pays off and makes ${first}'s name known.` },
      { age: base, year: id.year, title: "The pivotal decision", description: "Loyalty and ambition collide; the choice made here shapes the rest of this life." },
      { age: base + 9, year: "Later", title: "The cost of success", description: `A falling-out with ${names[1]} forces a reckoning.` },
      { age: base + 24, year: "Legacy", title: "What remains", description: `${first} chooses what to pass on — and what to let go.` },
    ],
    definingDecisions: [
      { title: "Leaving home", description: "Choosing an uncertain future over a safe one.", consequence: "Freedom, at the cost of belonging." },
      { title: "Accepting the mentor's offer", description: `Binding their future to ${names[0]}.`, consequence: "Rapid advancement and a debt that would come due." },
      { title: "The night of the pivotal decision", description: "Weighing loyalty against advancement.", consequence: "A legacy that would be argued about for years." },
    ],
    internalConflict: `${first} has always believed that ambition is a form of self-respect. Yet every step closer to the life they wanted took them a step further from the people who made it worth wanting. The central question of this life is whether that trade was ever necessary.`,
    lifePhilosophy: `${id.motto} The rest is choosing who you will be when no one is watching.`,
    philosophicalReflection: `Somewhere in ${u.name.toLowerCase()}, ${first} made different choices and became someone the present-day ${first} might barely recognise — or might recognise instantly. This life is fiction, but the question at its heart is not. Each of us carries the outlines of people we could have become: the one who left, the one who stayed, the one who said yes. We cannot live those lives. We can only notice which of their qualities we still carry, and decide which of them deserve a place in the life we actually have.`,
    imagePrompt: `Cinematic portrait of ${id.characterName}, a ${lower(id.occupation)} in ${id.location}, ${id.year}, an adult in their ${p.ageRange.replace("-", " to ")}s, ${id.traits.slice(0, 2).map(lower).join(" and ")} expression, ${u.imageStyle}`,
    initialScenario: {
      situation: `${id.year}, ${id.location}. ${id.pivotalDecision}`,
      choices: ["Protect those you love", "Reveal the truth", "Stay silent and watch", "Use the moment to rise"],
    },
  };
}

const SCENES = [
  { title: "A Door Left Open", hook: "A stranger offers you a way out of the life you were born into", choices: ["Take the offer and leave tonight", "Refuse and stay with the people who raised you", "Ask for time, and spy on the stranger first"] },
  { title: "The First Test", hook: "Your new patron asks you to carry a sealed message you were told never to read", choices: ["Deliver it unopened", "Read it before you hand it over", "Deliver a copy and keep the original"] },
  { title: "Rivals at the Gate", hook: "A rival publicly accuses you of a mistake that was not yours", choices: ["Answer the accusation in public", "Find out who is really behind it", "Let it pass and outwork them"] },
  { title: "The Price of Rising", hook: "Advancement is offered, if you will vouch for something you know is false", choices: ["Vouch for it and rise", "Refuse and accept the consequences", "Vouch for it, then quietly undo the harm"] },
  { title: "The Pivotal Night", hook: "Everything you have built is at risk, and only one person can be protected", choices: ["Protect the people you love", "Protect what you have built", "Gamble everything on a third way"] },
  { title: "What the Storm Leaves", hook: "In the aftermath, an old friend comes asking for the help you once promised", choices: ["Keep the promise, whatever it costs", "Help, but on your own terms", "Turn them away to protect yourself"] },
  { title: "The Reckoning", hook: "Someone you wronged long ago returns with the power to ruin you", choices: ["Confess and ask forgiveness", "Bargain with what they want", "Fight to keep what you have"] },
  { title: "The Last Choice", hook: "Old now, you must decide who will carry on your work", choices: ["Choose the one most like you", "Choose the one who challenged you most", "Let the work end with you"] },
];

function mockChapter(r: ChapterRequest) {
  const rand = seededRandom(`${r.seed}|${r.chapter}|${r.choice?.text ?? ""}`);
  const first = r.identity.characterName.split(" ")[0];
  const place = r.identity.location;
  const keys = r.stats.map((s) => s.key);
  const statChanges = r.choice ? [
    { stat: rand.pick(keys), delta: Math.round(rand.next() * 16) - 6 },
    { stat: rand.pick(keys), delta: Math.round(rand.next() * 12) - 8 },
  ] : [];
  const someone = r.bonds[0]?.name ?? r.dossier?.relationships[0]?.name ?? "Livia";
  const bondChanges = r.choice
    ? [{ name: someone, role: r.bonds[0]?.role ?? "Friend", delta: Math.round(rand.next() * 20) - 8 }]
    : r.bonds.length ? [] : [{ name: someone, role: "Oldest friend", delta: 15 }];
  const recap = r.current && r.choice ? `In "${r.current.title}" you chose to ${r.choice.text.charAt(0).toLowerCase()}${r.choice.text.slice(1).replace(/\.$/, "")}, and ${place} noticed.` : "";
  const outcome = r.choice
    ? `You ${r.choice.custom ? "try something no one expected: " : "decide: "}${r.choice.text.replace(/\.$/, "")}. The consequences arrive faster than you imagined. Some doors close quietly behind you; others open onto rooms you did not know existed. ${someone} watches you differently now, and you realise that in ${place}, every choice is remembered by someone.`
    : "";
  if (r.final) {
    return {
      previousRecap: recap, outcome, statChanges, bondChanges, chapter: null,
      ending: {
        title: `The Legacy of ${first}`,
        epilogue: `The years after that last choice were quieter than the ones before, but no less full. You lived long enough to see what your decisions had built and what they had cost. In ${place}, people still argue about you: some call you a builder, some a survivor, a few a fool who could have had more. ${someone} was there near the end, which mattered more than anything you had won. When you finally looked back, the life did not look like a straight road. It looked like a series of doors, each opened by a choice only you could have made, and each one leading somewhere you could not have reached any other way. It was, in the end, unmistakably yours.`,
        legacy: `${first} is remembered as someone who chose, again and again, and lived with every choice.`,
      },
    };
  }
  const scene = SCENES[(r.chapter - 1) % SCENES.length];
  const prevAge = r.current?.age ?? 15;
  const age = r.current ? prevAge + 3 + Math.floor(rand.next() * 6) : 17 + Math.floor(rand.next() * 4);
  const text = [
    `${place}. You are ${age}, and the world has begun to notice you. ${r.stage === "Beginnings" ? "You have spent your youth watching those with power and wondering what it would take to stand among them." : `The choices you have made so far follow you through every street and every room.`}`,
    `${scene.hook}. ${someone} is the only one you could tell, and even that feels like a risk. The air feels heavy with what happens next.`,
    `Whatever you choose tonight, there will be no taking it back.`,
  ].join("\n\n");
  return {
    previousRecap: recap, outcome, statChanges, bondChanges,
    chapter: { title: scene.title, age, text, choices: scene.choices },
    ending: null,
  };
}

export class MockNarrativeProvider implements NarrativeProvider {
  readonly name = "mock";
  async generateFreeIdentity(ctx: NarrativeContext) {
    return {
      data: buildIdentity(ctx.universe, ctx.profile, ctx.seed),
      usage: { provider: "mock", model: "mock", inputTokens: 0, outputTokens: 0, costUsd: 0 },
    };
  }
  async generateChapter(req: ChapterRequest) {
    return { data: mockChapter(req), usage: { provider: "mock", model: "mock", inputTokens: 0, outputTokens: 0, costUsd: 0 } };
  }
  async generatePremiumDossier(ctx: NarrativeContext, identity: FreeIdentity) {
    return {
      data: buildDossier(ctx.universe, ctx.profile, identity),
      usage: { provider: "mock", model: "mock", inputTokens: 0, outputTokens: 0, costUsd: 0 },
    };
  }
}
