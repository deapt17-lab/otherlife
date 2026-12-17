"use client";

import { useState } from "react";

export function SaveEmail({ title = "Keep your lives safe", description = "We'll email you a link so you can return to your lives on any device. No password needed." }: { title?: string; description?: string }) {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [msg, setMsg] = useState("");
  const [devLink, setDevLink] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setState("sending");
    const res = await fetch("/api/account/email", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email }) });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) { setState("error"); setMsg(json?.error?.message ?? "Something went wrong"); return; }
    setState("sent"); setMsg(json.message); setDevLink(json.devLink ?? null);
  }

  return (
    <div className="glass rounded-3xl p-6">
      <h3 className="font-display text-2xl">{title}</h3>
      <p className="mt-1 text-sm text-offwhite/65">{description}</p>
      {state === "sent" ? (
        <div className="mt-4 text-sm text-lavender">
          <p>{msg} Check your inbox.</p>
          {devLink && <p className="mt-2 text-offwhite/60">Dev mode: <a className="underline" href={devLink}>open the magic link</a></p>}
        </div>
      ) : (
        <form onSubmit={submit} className="mt-4 flex flex-col gap-3 sm:flex-row">
          <input type="email" required className="field" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
          <button className="btn-primary shrink-0" disabled={state === "sending"}>{state === "sending" ? "Sending…" : "Email me a link"}</button>
        </form>
      )}
      {state === "error" && <p className="mt-2 text-sm text-red-300">{msg}</p>}
    </div>
  );
}
