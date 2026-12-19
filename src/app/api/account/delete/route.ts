import { NextResponse } from "next/server";
import { assertSameOrigin, handleRouteError, jsonError } from "@/lib/http";
import { getRepository } from "@/lib/store";
import { clearOwnerCookie, getCurrentUser } from "@/lib/session";
import { cancelMembershipForDeletion } from "@/lib/services/subscriptions";

/** Deletes the current user's lives, profiles and photos. */
export async function POST(req: Request) {
  try {
    assertSameOrigin(req);
    const user = await getCurrentUser();
    if (!user) return jsonError("Nothing to delete", 404, "not_found");
    // Stop any membership billing first, so a deleted account is never charged again.
    await cancelMembershipForDeletion(user.id);
    await getRepository().deleteUserData(user.id);
    await clearOwnerCookie();
    return NextResponse.json({ ok: true });
  } catch (e) {
    return handleRouteError(e);
  }
}
