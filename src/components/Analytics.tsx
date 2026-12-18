"use client";

import { useEffect } from "react";
import posthog from "posthog-js";

const KEY = process.env.NEXT_PUBLIC_POSTHOG_KEY;
const EU = (process.env.NEXT_PUBLIC_POSTHOG_HOST ?? "").includes("eu.");
let started = false;

/** Initialises PostHog when a key is configured. No-ops otherwise. */
export function Analytics() {
  useEffect(() => {
    if (!KEY) {
      if (process.env.NODE_ENV === "development") {
        console.error("NEXT_PUBLIC_POSTHOG_KEY variable required by PostHog is missing or un-configured, this causes events to be silently missed. This error stops appearing once NEXT_PUBLIC_POSTHOG_KEY is configured");
      }
      return;
    }
    if (started) return;
    started = true;
    posthog.init(KEY, {
      // Sent through /ingest on our own domain (see next.config.ts) so ad blockers don't drop it.
      api_host: "/ingest",
      ui_host: EU ? "https://eu.posthog.com" : "https://us.posthog.com",
      capture_pageview: "history_change",
      person_profiles: "identified_only",
      // Uncaught errors and unhandled promise rejections reach PostHog error tracking.
      capture_exceptions: true,
      // People type personal answers into our forms: never record sessions or capture typed text.
      disable_session_recording: true,
      mask_all_element_attributes: true,
    });
    void syncIdentity();
  }, []);
  return null;
}

let identifiedAs: string | null = null;

/**
 * Ties the browser to the app's own stable user id (the ol_uid owner, set by the server).
 * Called on load and again once a visit creates or changes the owner (first generation, magic-link
 * login); resets when the owner is gone (data deleted). Email is a person property, never an event property.
 */
export async function syncIdentity() {
  if (!KEY || !started) return;
  try {
    const res = await fetch("/api/account/email", { cache: "no-store" });
    if (!res.ok) return;
    const { user } = (await res.json()) as { user: { id: string; email: string | null } | null };
    if (!user?.id) {
      if (identifiedAs || posthog._isIdentified()) posthog.reset();
      identifiedAs = null;
      return;
    }
    if (identifiedAs === user.id) return;
    // Switching directly between accounts (e.g. magic link into an existing account): start clean first.
    if (posthog._isIdentified() && posthog.get_distinct_id() !== user.id) posthog.reset();
    posthog.identify(user.id, user.email ? { email: user.email } : undefined);
    identifiedAs = user.id;
  } catch {
    // Identification is best-effort and must never affect the app.
  }
}

/** Funnel events: landing_cta, universe_selected, questionnaire_completed, life_generated, checkout_started, premium_ready, share_clicked … */
export function track(event: string, props?: Record<string, unknown>) {
  if (KEY && started) posthog.capture(event, props);
  else if (process.env.NODE_ENV !== "production") console.debug("[track]", event, props ?? {});
}
