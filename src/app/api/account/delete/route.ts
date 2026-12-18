import { NextResponse } from "next/server";
import { assertSameOrigin, handleRouteError, jsonError } from "@/lib/http";
import { captureServer } from "@/lib/posthog-server";
import { getRepository } from "@/lib/store";
import { clearOwnerCookie, getCurrentUser } from "@/lib/session";

/** Deletes the current user's lives, profiles and photos. */
export async function POST(req: Request) {
  try {
    assertSameOrigin(req);
    const user = await getCurrentUser();
    if (!user) return jsonError("Nothing to delete", 404, "not_found");
    await getRepository().deleteUserData(user.id);
    await clearOwnerCookie();
    await captureServer(user.id, "account_data_deleted");
    return NextResponse.json({ ok: true });
  } catch (e) {
    return handleRouteError(e);
  }
}
