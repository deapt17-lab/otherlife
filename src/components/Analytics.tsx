"use client";

import { useEffect } from "react";
import posthog from "posthog-js";

const KEY = process.env.NEXT_PUBLIC_POSTHOG_KEY;
const HOST = process.env.NEXT_PUBLIC_POSTHOG_HOST ?? "https://us.i.posthog.com";
let started = false;

/** Initialises PostHog when a key is configured. No-ops otherwise. */
export function Analytics() {
  useEffect(() => {
    if (!KEY || started) return;
    started = true;
    posthog.init(KEY, { api_host: HOST, capture_pageview: "history_change", person_profiles: "identified_only" });
  }, []);
  return null;
}

/** Funnel events: landing_cta, universe_selected, questionnaire_completed, life_generated, checkout_started, premium_ready, share_clicked … */
export function track(event: string, props?: Record<string, unknown>) {
  if (KEY && started) posthog.capture(event, props);
  else if (process.env.NODE_ENV !== "production") console.debug("[track]", event, props ?? {});
}
