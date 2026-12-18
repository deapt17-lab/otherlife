import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Inter } from "next/font/google";
import Link from "next/link";
import { Analytics } from "@/components/Analytics";
import "./globals.css";

const cormorant = Cormorant_Garamond({ variable: "--font-cormorant", subsets: ["latin"], weight: ["400", "500", "600"], style: ["normal", "italic"] });
const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"),
  title: { default: "Otherlife — Somewhere, another version of you exists.", template: "%s · Otherlife" },
  description: "Discover who you could have been in another world, another century or another reality. AI-powered fictional alternate lives.",
  openGraph: { title: "Otherlife", description: "Somewhere, another version of you exists. Discover who you could have been — free.", type: "website", siteName: "Otherlife" },
  twitter: { card: "summary_large_image", title: "Otherlife", description: "Somewhere, another version of you exists." },
};

export const viewport: Viewport = { themeColor: "#080B14", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${cormorant.variable} ${inter.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <div className="cosmos" aria-hidden />
        <header className="sticky top-0 z-30 backdrop-blur-md bg-midnight/40 border-b border-white/5">
          <nav className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4">
            <Link href="/" className="font-display text-2xl tracking-[0.18em] text-offwhite">OTHERLIFE</Link>
            <div className="flex items-center gap-5 text-sm text-offwhite/75">
              <Link href="/universes" className="hidden sm:inline hover:text-offwhite">Universes</Link>
              <Link href="/dashboard" className="hover:text-offwhite">My lives</Link>
            </div>
          </nav>
        </header>
        <main className="flex-1">{children}</main>
        <footer className="border-t border-white/5 mt-24">
          <div className="mx-auto max-w-6xl px-5 py-10 text-sm text-offwhite/50 flex flex-col sm:flex-row gap-4 justify-between">
            <p>Otherlife is fictional entertainment — not a prediction, assessment or scientific simulation.</p>
            <div className="flex gap-5">
              <Link href="/privacy" className="hover:text-offwhite">Privacy</Link>
              <Link href="/terms" className="hover:text-offwhite">Terms</Link>
              <Link href="/recover" className="hover:text-offwhite">Recover lives</Link>
            </div>
          </div>
        </footer>
        <Analytics />
      </body>
    </html>
  );
}
