import { Suspense } from "react";
import TeamClient from "@/components/TeamClient";

// The dynamic `params` access happens inside the Suspense boundary so the
// route prerenders a static shell and streams the team detail in.
// `?league=` carries the competition the user clicked from (match or
// table); the API falls back to the team's default league without it.
async function TeamLoader(props: PageProps<"/team/[id]">) {
  const { id } = await props.params;
  const searchParams = await props.searchParams;
  const league =
    typeof searchParams?.league === "string" ? searchParams.league : undefined;
  return <TeamClient id={id} leagueId={league} />;
}

function TeamFallback() {
  return (
    <div className="animate-pulse space-y-4">
      <div className="h-8 w-48 rounded bg-zinc-200 dark:bg-zinc-800" />
      <div className="h-40 rounded-xl bg-zinc-200 dark:bg-zinc-800" />
      <div className="h-32 rounded-xl bg-zinc-200 dark:bg-zinc-800" />
    </div>
  );
}

export default function TeamPage(props: PageProps<"/team/[id]">) {
  return (
    <Suspense fallback={<TeamFallback />}>
      <TeamLoader {...props} />
    </Suspense>
  );
}
