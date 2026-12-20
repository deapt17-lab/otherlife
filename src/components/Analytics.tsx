"use client";

import { useEffect, useState } from "react";
import posthog from "posthog-js";

const KEY = process.env.NEXT_PUBLIC_POSTHOG_KEY;
const EU = (process.env.NEXT_PUBLIC_POSTHOG_HOST ?? "").includes("eu.");
let started = false;

const INTERNAL_KEY = "ol_internal";

/**
 * Owner devices: open any page with ?internal=1 once to stop analytics on this
 * browser (?internal=0 turns it back on). Stored in localStorage only.
 */
let flagCache: { internal: boolean; changed: "on" | "off" | null } | null = null;
function readInternalFlag(): { internal: boolean; changed: "on" | "off" | null } {
  if (flagCache) return flagCache;
  flagCache = readInternalFlagOnce();
  return flagCache;
}
function readInternalFlagOnce(): { internal: boolean; changed: "on" | "off" | null } {
  try {
    const url = new URL(window.location.href);
    const v = url.searchParams.get("internal");
    let changed: "on" | "off" | null = null;
    if (v === "1") { localStorage.setItem(INTERNAL_KEY, "1"); changed = "off"; }
    if (v === "0") { localStorage.removeItem(INTERNAL_KEY); changed = "on"; }
    if (v !== null) {
      url.searchParams.delete("internal");
      window.history.replaceState(window.history.state, "", url.pathname + url.search + url.hash);
    }
    return { internal: localStorage.getItem(INTERNAL_KEY) === "1", changed };
  } catch {
    return { internal: false, changed: null };
  }
}

/** Initialises PostHog when a key is configured. No-ops otherwise. */
export function Analytics() {
  const [notice, setNotice] = useState<string | null>(null);
  useEffect(() => {
    const { internal, changed } = readInternalFlag();
    if (changed) {
      const t0 = setTimeout(() => setNotice(changed === "off"
        ? "Analytics is now off on this device — your visits won't be counted."
        : "Analytics is back on for this device."), 0);
      const t1 = setTimeout(() => setNotice(null), 6000);
      const t2 = changed === "on" ? setTimeout(() => window.location.reload(), 2500) : undefined;
      return () => { clearTimeout(t0); clearTimeout(t1); clearTimeout(t2); };
    }
    if (internal || !KEY || started) return;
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
  if (!notice) return null;
  return (
    <div role="status" className="fixed inset-x-4 bottom-4 z-50 mx-auto max-w-md rounded-2xl border border-lavender/40 bg-midnight/95 p-4 text-center text-sm text-offwhite shadow-xl">
      {notice}
    </div>
  );
}

/** Funnel events: landing_cta, universe_selected, questionnaire_completed, life_generated, checkout_started, premium_ready, share_clicked … */
export function track(event: string, props?: Record<string, unknown>) {
  if (KEY && started) posthog.capture(event, props);
  else if (process.env.NODE_ENV !== "production") console.debug("[track]", event, props ?? {});
}
