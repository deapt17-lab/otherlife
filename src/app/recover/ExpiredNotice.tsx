"use client";
import { useSearchParams } from "next/navigation";
export function ExpiredNotice() {
  const p = useSearchParams();
  if (p.get("error") !== "expired") return null;
  return <p className="mt-6 rounded-xl border border-amber-300/30 bg-amber-500/10 p-3 text-sm text-amber-100">That link has expired or is invalid. Request a new one below.</p>;
}
