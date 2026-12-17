import { NextResponse } from "next/server";
import { config } from "@/lib/env";
import { safeEqual } from "@/lib/crypto";
import { getRepository } from "@/lib/store";

/**
 * Enforces the photo retention policy: uploaded photos that were never used
 * for a paid portrait are deleted after PHOTO_RETENTION_DAYS.
 * Schedule daily (e.g. Vercel Cron) with `Authorization: Bearer $CRON_SECRET`.
 */
export async function GET(req: Request) {
  const secret = config.cronSecret();
  const auth = req.headers.get("authorization") ?? "";
  if (!secret || !safeEqual(auth, `Bearer ${secret}`)) return NextResponse.json({ error: "Unauthorised" }, { status: 401 });
  const repo = getRepository();
  const cutoff = new Date(Date.now() - config.photoRetentionDays() * 86_400_000).toISOString();
  const profiles = await repo.listProfilesWithPhotosBefore(cutoff);
  for (const p of profiles) {
    if (p.photo_path) await repo.deletePhoto(p.photo_path).catch(() => {});
    await repo.clearProfilePhoto(p.id);
  }
  return NextResponse.json({ deletedPhotos: profiles.length });
}
