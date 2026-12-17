import { NextResponse } from "next/server";
import { z } from "zod";
import { handleRouteError, readJson } from "@/lib/http";
import { getRepository } from "@/lib/store";
import { UNIVERSE_IDS } from "@/lib/universes";

/** Protected by HTTP basic auth in src/proxy.ts. */
export async function POST(req: Request) {
  try {
    const body = z.object({ id: z.enum(UNIVERSE_IDS), active: z.boolean() }).parse(await readJson(req));
    await getRepository().setUniverseActive(body.id, body.active);
    return NextResponse.json({ ok: true });
  } catch (e) {
    return handleRouteError(e);
  }
}
