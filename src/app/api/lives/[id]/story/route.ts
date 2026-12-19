import { NextResponse } from "next/server";
import { z } from "zod";
import { assertSameOrigin, handleRouteError, readJson } from "@/lib/http";
import { clientIp, rateLimit } from "@/lib/ratelimit";
import { chooseInStory, getStory, restartStory, startStory } from "@/lib/services/story";
import { getCurrentUser } from "@/lib/session";
import { CUSTOM_ACTION_MAX } from "@/lib/story/model";

export const maxDuration = 120;

const Body = z.discriminatedUnion("action", [
  z.object({ action: z.literal("start") }),
  z.object({ action: z.literal("restart") }),
  z.object({
    action: z.literal("choose"),
    eventId: z.string().uuid(),
    choice: z.number().int().min(0).max(2).optional(),
    custom: z.string().max(CUSTOM_ACTION_MAX * 2).optional(),
  }).refine((v) => v.choice !== undefined || !!v.custom, { message: "Pick a choice or describe an action" }),
]);

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    return NextResponse.json(await getStory(id, await getCurrentUser()));
  } catch (e) {
    return handleRouteError(e);
  }
}

/** Starts a story (chapter one is free), makes a choice, or restarts a finished life. */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    assertSameOrigin(req);
    const { id } = await params;
    const body = Body.parse(await readJson(req));
    const rl = rateLimit(`story:${clientIp(req)}`, 30, 10 * 60_000);
    if (!rl.ok) return NextResponse.json({ error: { message: "Slow down a little — your other life will wait.", code: "rate_limited" } }, { status: 429 });
    const user = await getCurrentUser();
    const view = body.action === "start" ? await startStory(id, user)
      : body.action === "restart" ? await restartStory(id, user)
      : await chooseInStory(id, user, { eventId: body.eventId, choice: body.choice, action: body.custom });
    return NextResponse.json(view);
  } catch (e) {
    return handleRouteError(e);
  }
}
