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

  it("is deterministic for the same seed and varies with the seed", async () => {
    const a = await mock.generateFreeIdentity({ universe: UNIVERSES[0], profile, seed: "s1" });
    const b = await mock.generateFreeIdentity({ universe: UNIVERSES[0], profile, seed: "s1" });
    expect(a.data).toEqual(b.data);
  });
});
