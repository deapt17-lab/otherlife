"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Portal } from "@/components/Portal";

export function CheckoutRedirect() {
  const params = useSearchParams();
  const [error, setError] = useState<string | null>(null);
  const once = useRef(false);
  const lifeId = params.get("life") ?? "";
  const product = params.get("product") === "multiverse" ? "multiverse" : "premium";

  useEffect(() => {
    if (once.current) return; once.current = true;
    (async () => {
      const res = await fetch("/api/checkout", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ lifeId, product }) });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.url) { setError(json?.error?.message ?? "Could not start checkout"); return; }
      window.location.href = json.url;
    })();
  }, [lifeId, product]);

  return (
    <section className="mx-auto flex min-h-[70vh] max-w-md flex-col items-center justify-center px-5 text-center">
      <Portal className="w-48" fast={!error} />
      {error ? (
        <><p className="mt-8 font-display text-3xl">{error}</p><Link href={lifeId ? `/life/${lifeId}` : "/dashboard"} className="btn-ghost mt-6">Go back</Link></>
      ) : (
        <p className="mt-8 font-display text-2xl">Opening secure checkout…</p>
      )}
    </section>
  );
}
