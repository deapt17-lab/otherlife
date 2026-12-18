"use client";

import { useEffect } from "react";
import posthog from "posthog-js";
import NextError from "next/error";

/** Catches errors in the root layout / first render, before autocapture can see them. */
export default function GlobalError({ error }: { error: Error & { digest?: string } }) {
  useEffect(() => {
    posthog.captureException(error);
  }, [error]);
  return (
    <html>
      <body>
        <NextError statusCode={0} />
      </body>
    </html>
  );
}
