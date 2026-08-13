"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { cn } from "@/lib/utils";
import type { TimeRange } from "@/lib/data/command-center/types";

const RANGES: { value: TimeRange; label: string }[] = [
  { value: "today", label: "Today" },
  { value: "week", label: "This week" },
  { value: "month", label: "This month" },
  { value: "all", label: "All time" },
];

export function TimeRangeTabs({ current }: { current: TimeRange }) {
  const pathname = usePathname();
  const params = useSearchParams();

  return (
    <div style={{ display: "flex", gap: 6 }}>
      {RANGES.map((r) => {
        const query = new URLSearchParams(params.toString());
        query.set("range", r.value);
        const active = current === r.value;
        return (
          <Link
            key={r.value}
            href={`${pathname}?${query.toString()}`}
            className={cn(
              "rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors",
              active
                ? "bg-neutral-900 text-white dark:bg-white dark:text-neutral-900"
                : "text-neutral-600 hover:bg-neutral-100 dark:text-neutral-300 dark:hover:bg-neutral-900"
            )}
          >
            {r.label}
          </Link>
        );
      })}
    </div>
  );
}
