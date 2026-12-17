import Link from "next/link";
export default function NotFound() {
  return (
    <section className="mx-auto max-w-xl px-5 py-24 text-center">
      <p className="eyebrow">404</p>
      <h1 className="mt-4 font-display text-5xl">This reality doesn&apos;t exist.</h1>
      <p className="mt-3 text-offwhite/65">Perhaps it does, somewhere else.</p>
      <Link href="/" className="btn-primary mt-8">Return home</Link>
    </section>
  );
}
