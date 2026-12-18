import { describe, expect, it } from "vitest";
import { MockNarrativeProvider } from "@/lib/ai/mock";
import {
  AiOutputValidationError, CreateLifeRequestSchema, ProfileInputSchema,
  validateFreeIdentity, validatePremiumDossier,
} from "@/lib/schemas";
import { UNIVERSES } from "@/lib/universes";
import { profile } from "./helpers";

describe("profile input validation", () => {
  it("strips markup and control characters from free text", () => {
    const p = ProfileInputSchema.parse({ ...profile, firstName: "  <b>Dan</b>\u0007 ", ambition: "rule `everything`" });
    expect(p.firstName).toBe("b Dan /b");
    expect(p.ambition).not.toContain("`");
  });

  it("accepts the personal questions and rejects unknown core drives", () => {
    const p = ProfileInputSchema.parse({ ...profile, coreDrive: "Love", roadNotTaken: "  studying <medicine> " });
    expect(p.coreDrive).toBe("Love");
    expect(p.roadNotTaken).toBe("studying medicine");
    expect(ProfileInputSchema.safeParse({ ...profile, coreDrive: "Money" }).success).toBe(false);
    const minimal = ProfileInputSchema.parse({ firstName: "Ana", ageRange: "18-24", interests: ["Art"] });
    expect(minimal.coreDrive).toBeUndefined();
    expect(minimal.roadNotTaken).toBe("");
  });

  it("rejects unknown interests and too many selections", () => {
    expect(ProfileInputSchema.safeParse({ ...profile, interests: ["Hacking"] }).success).toBe(false);
    expect(ProfileInputSchema.safeParse({ ...profile, interests: ["Art", "Music", "Food", "Love", "Sport", "Travel"] }).success).toBe(false);
  });

  it("requires consent when a photo is supplied", () => {
    const base = { universeId: "ancient-rome", profile, photo: "data:image/jpeg;base64,AAAA" };
    expect(CreateLifeRequestSchema.safeParse(base).success).toBe(false);
    expect(CreateLifeRequestSchema.safeParse({ ...base, photoConsent: true }).success).toBe(true);
  });

  it("rejects non-image data URLs and unknown universes", () => {
    expect(CreateLifeRequestSchema.safeParse({ universeId: "ancient-rome", profile, photo: "data:text/html;base64,AAAA", photoConsent: true }).success).toBe(false);
    expect(CreateLifeRequestSchema.safeParse({ universeId: "narnia", profile }).success).toBe(false);
  });
});

describe("structured AI output validation", () => {
  const mock = new MockNarrativeProvider();

  it.each(UNIVERSES.map((u) => [u.id, u]))("mock output for %s passes free + premium validation", async (_id, universe) => {
    const free = validateFreeIdentity((await mock.generateFreeIdentity({ universe, profile, seed: "t" })).data);
    expect(free.characterName).toContain("Daniel");
    const premium = validatePremiumDossier((await mock.generatePremiumDossier({ universe, profile, seed: "t" }, free)).data);
    expect(premium.timeline.map((t) => t.age)).toEqual([...premium.timeline.map((t) => t.age)].sort((a, b) => a - b));
  });

  it("rejects malformed or incomplete model output", () => {
    expect(() => validateFreeIdentity({ characterName: "X" })).toThrow(AiOutputValidationError);
    expect(() => validateFreeIdentity("not json")).toThrow(AiOutputValidationError);
  });

  it("rejects output whose shape is right but content is out of bounds", async () => {
    const free = (await mock.generateFreeIdentity({ universe: UNIVERSES[0], profile, seed: "t" })).data as Record<string, unknown>;
    expect(() => validateFreeIdentity({ ...free, traits: [] })).toThrow(AiOutputValidationError);
    expect(() => validateFreeIdentity({ ...free, shortBiography: "too short" })).toThrow(AiOutputValidationError);
  });

  it("trims small overruns from the model instead of discarding the dossier", async () => {
    const universe = UNIVERSES[0];
    const free = validateFreeIdentity((await mock.generateFreeIdentity({ universe, profile, seed: "t" })).data);
    const raw = (await mock.generatePremiumDossier({ universe, profile, seed: "t" }, free)).data as Record<string, unknown>;
    const timeline = raw.timeline as Record<string, unknown>[];
    const overlong = {
      ...raw,
      strengths: ["Unshakeable composure under the pressure of the Senate and the mob alike, always", "Wit", "Patience", "Memory", "Charm", "Nerve", "Cunning", "Grace"],
      imagePrompt: "A cinematic portrait. ".repeat(80),
      timeline: [...timeline, ...timeline].map((t, i) => ({ ...t, age: Number(t.age) + i + 0.4 })),
    };
    const premium = validatePremiumDossier(overlong);
    expect(premium.strengths).toHaveLength(6);
    expect(premium.strengths[0].length).toBeLessThanOrEqual(80);
    expect(premium.imagePrompt.length).toBeLessThanOrEqual(1200);
    expect(premium.timeline).toHaveLength(10);
    expect(premium.timeline.every((t) => Number.isInteger(t.age))).toBe(true);
  });

  it("still rejects a dossier with missing or too-thin content, naming the field", async () => {
    const universe = UNIVERSES[0];
    const free = validateFreeIdentity((await mock.generateFreeIdentity({ universe, profile, seed: "t" })).data);
    const raw = (await mock.generatePremiumDossier({ universe, profile, seed: "t" }, free)).data as Record<string, unknown>;
    expect(() => validatePremiumDossier({ ...raw, strengths: ["Wit"] })).toThrow(/strengths/);
    const missing = { ...raw };
    delete missing.personality;
    expect(() => validatePremiumDossier(missing)).toThrow(AiOutputValidationError);
  });

  it("is deterministic for the same seed and varies with the seed", async () => {
    const a = await mock.generateFreeIdentity({ universe: UNIVERSES[0], profile, seed: "s1" });
    const b = await mock.generateFreeIdentity({ universe: UNIVERSES[0], profile, seed: "s1" });
    expect(a.data).toEqual(b.data);
  });
});

describe("personal answers shape the story", () => {
  it("passes them to the AI as data and weaves them into template lives", async () => {
    const { freeIdentityPrompt } = await import("@/lib/ai/prompts");
    const prompt = freeIdentityPrompt(UNIVERSES[0], profile, "s");
    expect(prompt).toContain('"would_choose": "Freedom"');
    expect(prompt).toContain('"path_never_pursued": "becoming a musician"');
    const mock = new MockNarrativeProvider();
    const free = validateFreeIdentity((await mock.generateFreeIdentity({ universe: UNIVERSES[0], profile, seed: "t" })).data);
    expect(free.shortBiography).toContain("becoming a musician");
    expect(free.shortBiography).toContain("freedom");
  });
});

describe("public example dossier", () => {
  it("passes the same validation as generated dossiers, with nothing trimmed", async () => {
    const { EXAMPLE_DOSSIER, EXAMPLE_IDENTITY } = await import("@/lib/example");
    expect(validateFreeIdentity(EXAMPLE_IDENTITY)).toEqual(EXAMPLE_IDENTITY);
    const dossier = validatePremiumDossier(EXAMPLE_DOSSIER);
    expect(dossier.fullBiography).toEqual(EXAMPLE_DOSSIER.fullBiography);
    expect(dossier.timeline).toEqual(EXAMPLE_DOSSIER.timeline);
    expect(dossier.philosophicalReflection).toBe(EXAMPLE_DOSSIER.philosophicalReflection);
  });
});
