import { NextResponse } from "next/server";
import { config } from "@/lib/env";
import { captureServer } from "@/lib/posthog-server";
import { verifyMagicLink } from "@/lib/services/account";
import { getCurrentUser, setOwnerCookie } from "@/lib/session";

export async function GET(req: Request) {
  const token = new URL(req.url).searchParams.get("token");
  const user = await verifyMagicLink(token ?? "", await getCurrentUser());
  if (!user) return NextResponse.redirect(`${config.appUrl()}/recover?error=expired`);
  await setOwnerCookie(user.id);
  await captureServer(user.id, "magic_link_verified");
  return NextResponse.redirect(`${config.appUrl()}/dashboard?welcome=1`);
}
