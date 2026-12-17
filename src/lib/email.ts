import { config, isProduction } from "./env";

export interface SentEmail { to: string; subject: string; html: string }

/** Development outbox so the recovery flow is testable without an email provider. */
export const devOutbox: SentEmail[] = [];

export async function sendEmail(msg: SentEmail): Promise<void> {
  const key = config.resendApiKey();
  if (!key) {
    if (isProduction) throw new Error("RESEND_API_KEY is required in production");
    devOutbox.push(msg);
    if (devOutbox.length > 50) devOutbox.shift();
    console.info(`[email:dev] to=${msg.to} subject="${msg.subject}"`);
    return;
  }
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: config.emailFrom(), to: [msg.to], subject: msg.subject, html: msg.html }),
  });
  if (!res.ok) throw new Error(`Email provider error ${res.status}`);
}

export function magicLinkEmail(link: string): { subject: string; html: string } {
  return {
    subject: "Your Otherlife link",
    html: `<div style="background:#080B14;color:#F5F5F7;font-family:Helvetica,Arial,sans-serif;padding:40px;text-align:center">
<p style="letter-spacing:6px;color:#B7A1ED;font-size:12px">OTHERLIFE</p>
<h1 style="font-family:Georgia,serif;font-weight:normal">Return to your other lives</h1>
<p style="color:#cfcfe0">Tap the button below to open your saved lives on this device. The link expires in 30 minutes.</p>
<p><a href="${link}" style="display:inline-block;background:#7954BC;color:#fff;padding:14px 28px;border-radius:999px;text-decoration:none">Open my lives</a></p>
<p style="color:#888;font-size:12px">If you didn't request this, you can ignore this email.</p></div>`,
  };
}
