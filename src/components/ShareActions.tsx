"use client";

import { useState } from "react";
import { track } from "./Analytics";

export function ShareActions({ lifeId, title }: { lifeId: string; title: string }) {
  const [copied, setCopied] = useState(false);
  // Same value on the server and in the browser, so the X/WhatsApp links always carry the full address.
  const origin = (process.env.NEXT_PUBLIC_APP_URL || "https://www.myotherlife.app").replace(/\/$/, "");
  const shareUrl = `${origin}/share/${lifeId}`;
  const text = `Somewhere, another version of me exists. I'm ${title}. Who are you in another life?`;

  async function nativeShare() {
    track("share_clicked", { method: "native" });
    try {
      const res = await fetch(`/api/card/${lifeId}?format=story`);
      const file = new File([await res.blob()], "otherlife.png", { type: "image/png" });
      if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], text, url: shareUrl }); return; }
      if (navigator.share) { await navigator.share({ text, url: shareUrl }); return; }
    } catch { /* user cancelled */ return; }
    await copy();
  }
  async function copy() {
    track("share_clicked", { method: "copy" });
    await navigator.clipboard.writeText(`${text} ${shareUrl}`);
    setCopied(true); setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="flex flex-wrap gap-3">
      <button onClick={nativeShare} className="btn-primary">Share my Otherlife</button>
      <a href={`/api/card/${lifeId}?download=1`} className="btn-ghost" onClick={() => track("share_clicked", { method: "download" })}>Download card</a>
      <a href={`/api/card/${lifeId}?format=story&download=1`} className="btn-ghost" onClick={() => track("share_clicked", { method: "download_story" })}>Story format</a>
      <button onClick={copy} className="btn-ghost">{copied ? "Copied ✓" : "Copy link"}</button>
      <a className="btn-ghost" target="_blank" rel="noopener noreferrer" href={`https://x.com/intent/post?text=${encodeURIComponent(text)}&url=${encodeURIComponent(shareUrl)}`}>Post on X</a>
      <a className="btn-ghost" target="_blank" rel="noopener noreferrer" href={`https://wa.me/?text=${encodeURIComponent(`${text} ${shareUrl}`)}`}>WhatsApp</a>
    </div>
  );
}
