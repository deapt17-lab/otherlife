import { NextResponse } from "next/server";
import { handleRouteError, jsonError } from "@/lib/http";
import { getRepository } from "@/lib/store";
import { toLifeView } from "@/lib/services/lives";
import { getCurrentUser } from "@/lib/session";

/** Owner-only status/details endpoint used for polling during premium generation. */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const user = await getCurrentUser();
    const life = await getRepository().getLife(id);
    if (!life || !user || life.user_id !== user.id) return jsonError("Not found", 404, "not_found");
    return NextResponse.json(toLifeView(life, user.id), { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    return handleRouteError(e);
  }
}
