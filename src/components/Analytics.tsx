"use client";

import { useEffect } from "react";
import posthog from "posthog-js";

const KEY = process.env.NEXT_PUBLIC_POSTHOG_KEY;
const EU = (process.env.NEXT_PUBLIC_POSTHOG_HOST ?? "").includes("eu.");
let started = false;

/** Initialises PostHog when a key is configured. No-ops otherwise. */
export function Analytics() {
  useEffect(() => {
    if (!KEY || started) return;
    started = true;
    posthog.init(KEY, {
      // Sent through /ingest on our own domain (see next.config.ts) so ad blockers don't drop it.
      api_host: "/ingest",
      ui_host: EU ? "https://eu.posthog.com" : "https://us.posthog.com",
      capture_pageview: "history_change",
      person_profiles: "identified_only",
      // People type personal answers into our forms: never record sessions or capture typed text.
      disable_session_recording: true,
      mask_all_element_attributes: true,
    });
  }, []);
  return null;
}

/** Funnel events: landing_cta, universe_selected, questionnaire_completed, life_generated, checkout_started, premium_ready, share_clicked … */
export function track(event: string, props?: Record<string, unknown>) {
  if (KEY && started) posthog.capture(event, props);
  else if (process.env.NODE_ENV !== "production") console.debug("[track]", event, props ?? {});
}
