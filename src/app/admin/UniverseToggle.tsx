"use client";
import { useState } from "react";
export function UniverseToggle({ id, active }: { id: string; active: boolean }) {
  const [on, setOn] = useState(active);
  async function flip() {
    const next = !on; setOn(next);
    const res = await fetch("/api/admin/universes", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, active: next }) });
    if (!res.ok) setOn(!next);
  }
  return <button onClick={flip} className="chip" aria-pressed={on}>{on ? "Active" : "Hidden"}</button>;
}
