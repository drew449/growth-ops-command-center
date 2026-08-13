import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { LucideIcon } from "lucide-react";

export function MetricCard({
  label,
  value,
  sublabel,
  icon: Icon,
  trend,
}: {
  label: string;
  value: string;
  sublabel?: string;
  icon?: LucideIcon;
  trend?: { direction: "up" | "down" | "flat"; label: string };
}) {
  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between space-y-0">
        <CardTitle>{label}</CardTitle>
        {Icon ? <Icon className="h-4 w-4 text-neutral-400" /> : null}
      </CardHeader>
      <CardContent className="pt-3">
        <div className="text-2xl font-semibold tracking-tight text-neutral-900 dark:text-white">
          {value}
        </div>
        {sublabel ? (
          <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">{sublabel}</p>
        ) : null}
        {trend ? (
          <p
            className={cn(
              "mt-1 text-xs font-medium",
              trend.direction === "up" && "text-emerald-600 dark:text-emerald-400",
              trend.direction === "down" && "text-red-600 dark:text-red-400",
              trend.direction === "flat" && "text-neutral-500"
            )}
          >
            {trend.label}
          </p>
        ) : null}
      </CardContent>
    </Card>
  );
}
