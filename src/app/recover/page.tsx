import { Suspense } from "react";
import { SaveEmail } from "@/components/SaveEmail";
import { ExpiredNotice } from "./ExpiredNotice";

export const metadata = { title: "Recover your lives" };

export default function RecoverPage() {
  return (
    <section className="mx-auto max-w-xl px-5 py-16">
      <h1 className="font-display text-5xl">Return to your other lives</h1>
      <p className="mt-3 text-offwhite/65">Enter the email you saved your lives with and we&apos;ll send you a secure link.</p>
      <Suspense><ExpiredNotice /></Suspense>
      <div className="mt-8"><SaveEmail title="Send me a link" description="The link opens your lives on this device and expires in 30 minutes." /></div>
    </section>
  );
}
