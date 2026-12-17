import { cookies } from "next/headers";
import { sign, unsign } from "./crypto";
import { isProduction } from "./env";
import { getRepository } from "./store";
import type { UserRecord } from "./types";

export const OWNER_COOKIE = "ol_uid";
const ONE_YEAR = 60 * 60 * 24 * 365;

/**
 * Users start anonymous: the first generation creates a user row and a signed,
 * http-only cookie that proves ownership. Adding an email (magic link) lets
 * them recover lives on other devices.
 */
export async function getCurrentUser(): Promise<UserRecord | null> {
  const jar = await cookies();
  const id = unsign(jar.get(OWNER_COOKIE)?.value);
  if (!id) return null;
  return getRepository().getUser(id);
}

export async function setOwnerCookie(userId: string) {
  const jar = await cookies();
  jar.set(OWNER_COOKIE, sign(userId), {
    httpOnly: true, secure: isProduction, sameSite: "lax", path: "/", maxAge: ONE_YEAR,
  });
}

export async function clearOwnerCookie() {
  (await cookies()).delete(OWNER_COOKIE);
}

/** For route handlers: returns the current user, creating an anonymous one if needed. */
export async function ensureUser(): Promise<UserRecord> {
  const existing = await getCurrentUser();
  if (existing) return existing;
  const user = await getRepository().createUser();
  await setOwnerCookie(user.id);
  return user;
}
