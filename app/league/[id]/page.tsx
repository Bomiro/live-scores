import { Suspense } from "react";
import LeagueClient from "@/components/LeagueClient";

// The dynamic `params` access happens inside the Suspense boundary so the
// route prerenders a static shell and streams the league detail in.
async function LeagueLoader(props: PageProps<"/league/[id]">) {
  const { id } = await props.params;
  return <LeagueClient id={id} />;
}

function LeagueFallback() {
  return (
    <div className="animate-pulse space-y-4">
      <div className="h-8 w-48 rounded bg-zinc-200 dark:bg-zinc-800" />
      <div className="h-40 rounded-xl bg-zinc-200 dark:bg-zinc-800" />
      <div className="h-32 rounded-xl bg-zinc-200 dark:bg-zinc-800" />
    </div>
  );
}

export default function LeaguePage(props: PageProps<"/league/[id]">) {
  return (
    <Suspense fallback={<LeagueFallback />}>
      <LeagueLoader {...props} />
    </Suspense>
  );
}
