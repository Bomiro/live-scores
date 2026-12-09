import { Suspense } from "react";
import MatchDetailClient from "@/components/MatchDetailClient";

// The dynamic `params` access happens inside the Suspense boundary so the
// route prerenders a static shell and streams the match detail in.
async function MatchLoader(props: PageProps<"/match/[id]">) {
  const { id } = await props.params;
  return <MatchDetailClient id={id} />;
}

function MatchFallback() {
  return (
    <div className="animate-pulse space-y-4">
      <div className="h-8 w-48 rounded bg-zinc-200 dark:bg-zinc-800" />
      <div className="h-40 rounded-xl bg-zinc-200 dark:bg-zinc-800" />
      <div className="h-32 rounded-xl bg-zinc-200 dark:bg-zinc-800" />
    </div>
  );
}

export default function MatchPage(props: PageProps<"/match/[id]">) {
  return (
    <Suspense fallback={<MatchFallback />}>
      <MatchLoader {...props} />
    </Suspense>
  );
}
