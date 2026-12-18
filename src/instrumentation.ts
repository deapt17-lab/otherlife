import { getPostHogServer } from "@/lib/posthog-server";

export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    getPostHogServer();
    try {
      // Dynamic import keeps the OpenTelemetry exporter out of the edge bundle. Emit and move on: never await delivery at boot.
      const { logEvent, shutdownLogs } = await import("@/lib/posthog-logs");
      logEvent("info", "server started", { node_env: process.env.NODE_ENV ?? "unknown" });
      process.once("SIGTERM", () => void shutdownLogs());
    } catch {
      // log export is optional
    }
  }
}

/** Next.js calls this when a Server Component, Route Handler or Server Action throws. */
export async function onRequestError(
  err: unknown,
  request: { path: string; method: string },
  context: { routerKind: string; routePath: string; routeType: string },
) {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  try {
    await getPostHogServer()?.captureExceptionImmediate(err, {
      properties: {
        path: request.path,
        method: request.method,
        route_path: context.routePath,
        route_type: context.routeType,
        router_kind: context.routerKind,
      },
    });
  } catch {
    // Error reporting must never fail the request.
  }
}
