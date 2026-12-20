import { afterEach, describe, expect, it, vi } from "vitest";
import { FalImageProvider, animeFromPhotoPrompt, animePrompt } from "@/lib/images";
import { getUniverse } from "@/lib/universes";

const universe = getUniverse("feudal-japan")!;
afterEach(() => { vi.unstubAllGlobals(); });

function stubFal(output: Record<string, unknown> = {}) {
  const calls: { url: string; body: Record<string, unknown> | null }[] = [];
  vi.stubGlobal("fetch", vi.fn(async (url: string, init?: RequestInit) => {
    calls.push({ url, body: init?.body ? JSON.parse(String(init.body)) : null });
    if (url.startsWith("https://fal.run/")) return new Response(JSON.stringify({ images: [{ url: "https://cdn.example/p.jpg" }], has_nsfw_concepts: [false], ...output }));
    return new Response(new Uint8Array([1, 2, 3]), { headers: { "content-type": "image/jpeg" } });
  }));
  return calls;
}

describe("anime portraits", () => {
  const fal = new FalImageProvider("k", "fal-ai/flux/dev", "fal-ai/flux-pro/kontext", 0.03, 0.04);
  const req = { prompt: "A tea master in Kyoto, 1702, calm expression", universe, title: "The Tea Master's Secret", name: "Dana Mori" };

  it("draws from the description in the anime style when there is no photo", async () => {
    const calls = stubFal();
    const r = await fal.generatePortrait(req);
    expect(calls[0].url).toBe("https://fal.run/fal-ai/flux/dev");
    expect(calls[0].body).toMatchObject({ image_size: "portrait_4_3", enable_safety_checker: true });
    expect(String(calls[0].body!.prompt)).toContain("anime");
    expect(calls[0].body!.image_url).toBeUndefined();
    expect(r).toMatchObject({ model: "fal-ai/flux/dev", costUsd: 0.03, contentType: "image/jpeg" });
  });

  it("restyles a consented photo with the reference model, keeping the likeness", async () => {
    const calls = stubFal();
    const r = await fal.generatePortrait({ ...req, referenceImage: "https://storage.example/signed/photo.jpg" });
    expect(calls[0].url).toBe("https://fal.run/fal-ai/flux-pro/kontext");
    expect(calls[0].body).toMatchObject({ image_url: "https://storage.example/signed/photo.jpg", aspect_ratio: "3:4", safety_tolerance: "2" });
    expect(String(calls[0].body!.prompt)).toMatch(/likeness/);
    expect(r).toMatchObject({ model: "fal-ai/flux-pro/kontext", costUsd: 0.04 });
  });

  it("rejects images the provider flags as unsafe", async () => {
    stubFal({ has_nsfw_concepts: [true] });
    await expect(fal.generatePortrait(req)).rejects.toThrow(/unsafe/);
  });

  it("builds prompts that end with the house style", () => {
    expect(animePrompt("A captain at sea.")).toMatch(/^Anime character portrait\. A captain at sea\. Art style: .*anime/);
    expect(animeFromPhotoPrompt("A captain at sea")).toContain("Transform the person in this photo");
  });
});

describe("portrait retries", () => {
  it("keeps the photo when drawing fails, and lets the owner retry without paying again", async () => {
    const { freshEnv, profile } = await import("./helpers");
    const { setImageProvider } = await import("@/lib/images");
    const { createFreeLife, generatePremium, retryPortrait, needsPortrait } = await import("@/lib/services/lives");
    const repo = freshEnv();
    process.env.IMAGE_PROVIDER = "fal";
    try {
      let fail = true;
      setImageProvider({
        name: "fal",
        generatePortrait: async () => { if (fail) throw new Error("fal.ai error 403"); return { data: Buffer.from("img"), contentType: "image/jpeg", model: "kontext", costUsd: 0.04 }; },
      });
      const user = await repo.createUser();
      const life = await createFreeLife({ user, universeId: "elder-realm", profile, photoConsent: true, photo: { data: Buffer.from("me"), contentType: "image/jpeg" } });
      const photoPath = (await repo.getProfile(life.profile_id))!.photo_path!;
      await repo.transitionPremiumStatus(life.id, ["locked"], "paid");
      const ready = await generatePremium(life.id, user.id);
      expect(ready.premium_status).toBe("ready");
      expect(needsPortrait(ready)).toBe(true);
      expect(await repo.getPhoto(photoPath)).not.toBeNull(); // kept for the retry

      const stranger = await repo.createUser();
      await expect(retryPortrait(life.id, stranger.id)).rejects.toMatchObject({ status: 404 });

      fail = false;
      const done = await retryPortrait(life.id, user.id);
      expect(needsPortrait(done)).toBe(false);
      expect(done.portrait_url).toMatch(/\.jpg$/);
      expect(await repo.getPhoto(photoPath)).toBeNull(); // deleted once used
    } finally {
      delete process.env.IMAGE_PROVIDER;
      setImageProvider(undefined);
    }
  });
});
