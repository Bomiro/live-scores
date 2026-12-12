"use client";

import { useLang } from "@/lib/i18n";

export default function LiveBadge({ minute }: { minute?: number | null }) {
  const { t } = useLang();
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-red-600 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-white">
      <span className="relative flex h-2 w-2">
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-white opacity-75" />
        <span className="relative inline-flex h-2 w-2 rounded-full bg-white" />
      </span>
      {t("live")}{minute ? ` ${minute}'` : ""}
    </span>
  );
}
