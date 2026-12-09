// Minimal root layout so the App Router builds.
// Arch owns the real layout/header — this is only the shell the API
// routes need to exist in a runnable Next.js app.

import type { ReactNode } from "react";

export const metadata = {
  title: "Live Scores",
  description: "Live football scores — live results, upcoming matches and league standings, auto-updating.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
