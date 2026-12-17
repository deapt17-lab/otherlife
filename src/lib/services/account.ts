import { z } from "zod";
import { createToken, verifyToken } from "../crypto";
import { magicLinkEmail, sendEmail } from "../email";
import { config } from "../env";
import { getRepository } from "../store";
import type { UserRecord } from "../types";

export const EmailSchema = z.string().trim().toLowerCase().email().max(254);

/** Always behaves the same whether or not the email exists (no account enumeration). */
export async function requestMagicLink(email: string, currentUserId: string | null): Promise<string> {
  const token = createToken({ email, from: currentUserId }, 30 * 60);
  const link = `${config.appUrl()}/api/account/verify?token=${encodeURIComponent(token)}`;
  await sendEmail({ to: email, ...magicLinkEmail(link) });
  return link;
}

/**
 * Consumes a magic-link token. Attaches the email to the current anonymous
 * user, or merges the anonymous user's lives into the existing account.
 * Returns the user that should own the session afterwards.
 */
export async function verifyMagicLink(token: string, currentUser: UserRecord | null): Promise<UserRecord | null> {
  const data = verifyToken<{ email: string; from: string | null }>(token);
  if (!data || !EmailSchema.safeParse(data.email).success) return null;
  const repo = getRepository();
  // Only merge/attach the browser's anonymous lives when the link was requested
  // from this same browser. This prevents "login CSRF", where an attacker sends
  // their own link to a victim to capture the victim's lives.
  const sameBrowser = !!currentUser && data.from === currentUser.id && !currentUser.email;
  const existing = await repo.getUserByEmail(data.email);
  if (existing) {
    if (sameBrowser && currentUser!.id !== existing.id) {
      await repo.mergeUsers(currentUser!.id, existing.id);
    }
    return repo.getUser(existing.id);
  }
  if (sameBrowser) {
    await repo.setUserEmail(currentUser!.id, data.email);
    return repo.getUser(currentUser!.id);
  }
  const user = await repo.createUser();
  await repo.setUserEmail(user.id, data.email);
  return repo.getUser(user.id);
}
