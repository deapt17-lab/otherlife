"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { syncIdentity } from "@/components/Analytics";

export function DeleteData() {
  const router = useRouter();
  const [confirm, setConfirm] = useState(false);
  const [done, setDone] = useState(false);
  async function del() {
    const res = await fetch("/api/account/delete", { method: "POST" });
    if (res.ok) { void syncIdentity(); setDone(true); setTimeout(() => { router.replace("/"); router.refresh(); }, 1200); }
  }
  if (done) return <p className="text-sm text-offwhite/60">Your data has been deleted.</p>;
  return (
    <div className="text-sm text-offwhite/50">
      <p>Delete all your lives, profile answers and photos. Purchase records are kept for accounting, without your personal details.</p>
      {!confirm ? (
        <button className="mt-3 underline hover:text-red-300" onClick={() => setConfirm(true)}>Delete my data</button>
      ) : (
        <div className="mt-3 flex gap-3">
          <button className="rounded-full border border-red-400/50 px-4 py-2 text-red-200 hover:bg-red-500/10" onClick={del}>Yes, delete everything</button>
          <button className="btn-ghost" onClick={() => setConfirm(false)}>Cancel</button>
        </div>
      )}
    </div>
  );
}
