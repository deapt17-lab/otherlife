import { beforeEach, describe, expect, it } from "vitest";
import { devOutbox } from "@/lib/email";
import { dossierEmail, esc } from "@/lib/notify";
import { createFreeLife, generatePremium } from "@/lib/services/lives";
import { chooseInStory, startStory } from "@/lib/services/story";
import { completeMockPlusCheckout } from "@/lib/services/subscriptions";
import type { MemoryRepository } from "@/lib/store/memory";
import { STORY_CHAPTERS } from "@/lib/story/model";
import { freshEnv, profile } from "./helpers";

let repo: MemoryRepository;
beforeEach(() => { repo = freshEnv(); devOutbox.length = 0; });

async function userWithEmail(email: string | null) {
  const u = await repo.createUser();
  if (email) await repo.setUserEmail(u.id, email);
  return (await repo.getUser(u.id))!;
}

describe("purchase emails", () => {
  it("emails the complete dossier once it is ready", async () => {
    const user = await userWithEmail("buyer@example.com");
    const life = await createFreeLife({ user, universeId: "ancient-rome", profile, photoConsent: false });
    await repo.transitionPremiumStatus(life.id, ["locked"], "paid");
    await generatePremium(life.id, user.id);
    await generatePremium(life.id, user.id); // already ready: no second email
    const mails = devOutbox.filter((m) => m.subject.startsWith("Your complete dossier"));
    expect(mails).toHaveLength(1);
    expect(mails[0].to).toBe("buyer@example.com");
    const ready = (await repo.getLife(life.id))!;
    for (const t of ["Biography", "Timeline", "Relationships", "Defining decisions", "Reflection", `/life/${life.id}`]) expect(mails[0].html).toContain(t);
    expect(mails[0].html).toContain(esc(ready.premium!.timeline[0].title));
  });

  it("sends nothing when there is no address to send to", async () => {
    const user = await userWithEmail(null);
    const life = await createFreeLife({ user, universeId: "ancient-rome", profile, photoConsent: false });
    await repo.transitionPremiumStatus(life.id, ["locked"], "paid");
    await generatePremium(life.id, user.id);
    expect((await repo.getLife(life.id))?.premium_status).toBe("ready");
    expect(devOutbox).toHaveLength(0);
  });

  it("escapes story text so it can't inject markup", async () => {
    const user = await userWithEmail("x@example.com");
    const life = await createFreeLife({ user, universeId: "ancient-rome", profile, photoConsent: false });
    await repo.transitionPremiumStatus(life.id, ["locked"], "paid");
    await generatePremium(life.id, user.id);
    const ready = (await repo.getLife(life.id))!;
    const evil = { ...ready.premium!, lifePhilosophy: `<script>alert(1)</script><a href="x">` };
    const { html } = dossierEmail(ready, evil, { plusEnabled: true });
    expect(html).not.toContain("<script>");
    expect(html).toContain("&lt;script&gt;");
  });

  it("welcomes new Otherlife+ members", async () => {
    const user = await userWithEmail("member@example.com");
    await completeMockPlusCheckout("mock_sub_plus_monthly_abc123", user);
    const mails = devOutbox.filter((m) => m.subject === "Welcome to Otherlife+");
    expect(mails).toHaveLength(1);
    expect(mails[0].to).toBe("member@example.com");
  });

  it("emails the whole story when a life ends", async () => {
    const user = await userWithEmail("player@example.com");
    await completeMockPlusCheckout("mock_sub_plus_monthly_def456", user);
    const life = await createFreeLife({ user, universeId: "ancient-rome", profile, photoConsent: false });
    let story = await startStory(life.id, user);
    for (let i = 0; i < STORY_CHAPTERS; i++) {
      story = await chooseInStory(life.id, user, { eventId: story.chapters.at(-1)!.id, choice: i % 3 });
    }
    const mails = devOutbox.filter((m) => m.subject.startsWith("Your story is complete"));
    expect(mails).toHaveLength(1);
    expect(mails[0].to).toBe("player@example.com");
    for (let c = 1; c <= STORY_CHAPTERS; c++) expect(mails[0].html).toContain(`Chapter ${c} ·`);
    expect(mails[0].html).toContain("Epilogue");
    expect(mails[0].html).toContain("You chose");
  });
});
