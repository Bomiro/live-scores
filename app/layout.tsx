import type { Metadata } from "next";
import { Suspense } from "react";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import Header from "@/components/Header";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://live-scores-one.vercel.app"),
  title: "LiveScore — Live Football Results",
  description:
    "Live football results, standings and match details for the top 8 leagues.",
  openGraph: {
    title: "LiveScore — Live Football Results",
    description:
      "Live football results, standings and match details for the top 8 leagues.",
    url: "/",
    siteName: "LiveScore",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "LiveScore — Live Football Results",
    description:
      "Live football results, standings and match details for the top 8 leagues.",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-zinc-50 text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100">
        {/* Header uses usePathname, so it streams in behind Suspense. */}
        <Suspense
          fallback={
            <header className="sticky top-0 z-40 border-b border-emerald-900 bg-emerald-950 text-white">
              <div className="mx-auto flex max-w-6xl items-center gap-2 px-4 py-3">
                <span className="text-lg font-extrabold tracking-tight">⚽ LiveScore</span>
              </div>
            </header>
          }
        >
          <Header />
        </Suspense>
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6">{children}</main>
        <footer className="border-t border-zinc-200 py-4 text-center text-xs text-zinc-500 dark:border-zinc-800">
          Live football results — data via ESPN / Football-Data.org through the
          team&apos;s API proxy.
        </footer>
      </body>
    </html>
  );
}
