import { NextResponse } from "next/server";
import { CreateLifeRequestSchema, PHOTO_MAX_BYTES } from "@/lib/schemas";
import { assertSameOrigin, handleRouteError, jsonError, readJson } from "@/lib/http";
import { clientIp, rateLimit } from "@/lib/ratelimit";
import { createFreeLife } from "@/lib/services/lives";
import { ensureUser } from "@/lib/session";
import { verifyHuman } from "@/lib/turnstile";

export async function POST(req: Request) {
  try {
    assertSameOrigin(req);
    const ip = clientIp(req);
    const rl = rateLimit(`create:${ip}`, 6, 10 * 60_000);
    if (!rl.ok) return jsonError("Too many lives at once. Take a breath and try again shortly.", 429, "rate_limited", { "Retry-After": String(rl.retryAfterSec) });

    const body = CreateLifeRequestSchema.parse(await readJson(req));
    if (body.website) return jsonError("Invalid request", 400, "invalid_request"); // honeypot
    if (!(await verifyHuman(body.turnstileToken, ip))) return jsonError("Please confirm you're human.", 403, "bot_check");

    let photo: { data: Buffer; contentType: string } | undefined;
    if (body.photo) {
      const [, mime, b64] = body.photo.match(/^data:(image\/[a-z]+);base64,(.+)$/)!;
      const data = Buffer.from(b64, "base64");
      if (data.length > PHOTO_MAX_BYTES) return jsonError("Photo is too large", 413, "too_large");
      photo = { data, contentType: mime };
    }

    const user = await ensureUser();
    const life = await createFreeLife({
      user, universeId: body.universeId, profile: body.profile, photo, photoConsent: body.photoConsent,
    });
    return NextResponse.json({ id: life.id }, { status: 201 });
  } catch (e) {
    return handleRouteError(e);
  }
}
