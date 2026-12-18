import { Suspense } from "react";
import { config } from "@/lib/env";
import { CreateForm } from "./CreateForm";

export const metadata = { title: "Create your profile" };

export default function CreatePage() {
  return (
    <section className="mx-auto max-w-2xl px-5 py-12">
      <Suspense fallback={<div className="h-[600px] animate-pulse rounded-3xl bg-navy/40" />}>
        <CreateForm photoEnabled={config.imageProvider() === "fal"} />
      </Suspense>
    </section>
  );
}
