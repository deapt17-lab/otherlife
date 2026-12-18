import { SeverityNumber, type AnyValueMap, type Logger } from "@opentelemetry/api-logs";
import { OTLPLogExporter } from "@opentelemetry/exporter-logs-otlp-http";
import { resourceFromAttributes } from "@opentelemetry/resources";
import { BatchLogRecordProcessor, LoggerProvider } from "@opentelemetry/sdk-logs";
import { after } from "next/server";

/**
 * Dedicated logger that ships to PostHog Logs over OTLP. Only lines emitted through `logEvent` leave the
 * process; the app's own console output and loggers are not routed here. Never put secrets, request
 * bodies or user-entered text in the attributes. Identify the person with `posthogDistinctId` (an id, not an email).
 */
let provider: LoggerProvider | null | undefined;
let logger: Logger | null = null;

function getProvider(): LoggerProvider | null {
  if (provider !== undefined) return provider;
  const key = process.env.NEXT_PUBLIC_POSTHOG_KEY;
  const host = process.env.NEXT_PUBLIC_POSTHOG_HOST;
  if (!key || !host) {
    provider = null; // logs are optional; the PostHog events integration already warns about a missing key
    return provider;
  }
  provider = new LoggerProvider({
    resource: resourceFromAttributes({ "service.name": "otherlife" }),
    processors: [
      new BatchLogRecordProcessor({
        exporter: new OTLPLogExporter({
          url: `${host.replace(/\/$/, "")}/i/v1/logs`,
          headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
        }),
      }),
    ],
  });
  // Take the logger from the provider we built, not the global `logs` API (which can stay a no-op on version skew).
  logger = provider.getLogger("otherlife");
  return provider;
}

type Level = "info" | "warn" | "error";
const SEVERITY: Record<Level, SeverityNumber> = {
  info: SeverityNumber.INFO,
  warn: SeverityNumber.WARN,
  error: SeverityNumber.ERROR,
};

/**
 * Emits one log line to PostHog and returns immediately (never awaited by callers). Inside a request the
 * flush is deferred with `after()`, so the response is never held up; elsewhere the batch processor sends it.
 */
export function logEvent(level: Level, body: string, attributes: AnyValueMap = {}) {
  try {
    const p = getProvider();
    if (!p || !logger) return;
    logger.emit({ severityNumber: SEVERITY[level], severityText: level.toUpperCase(), body, attributes });
    try {
      after(async () => {
        await p.forceFlush().catch(() => {});
      });
    } catch {
      // Not inside a request scope (e.g. boot): the batch processor flushes on its own timer.
    }
  } catch {
    // logging must never fail the app
  }
}

/** Flushes pending lines at shutdown, with a bounded wait. */
export async function shutdownLogs() {
  const p = provider;
  if (!p) return;
  await Promise.race([p.shutdown().catch(() => {}), new Promise((r) => setTimeout(r, 3000))]);
}
