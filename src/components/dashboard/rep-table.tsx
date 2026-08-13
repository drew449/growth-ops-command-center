import { formatCurrency, formatNumber, formatPercent } from "@/lib/utils";
import type { RepPerformance } from "@/lib/data/types";

export function RepTable({ reps }: { reps: RepPerformance[] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-neutral-200 text-left text-xs uppercase tracking-wide text-neutral-500 dark:border-neutral-800 dark:text-neutral-400">
            <th className="py-2 pr-4 font-medium">Rep</th>
            <th className="py-2 pr-4 font-medium">Won</th>
            <th className="py-2 pr-4 font-medium">Revenue</th>
            <th className="py-2 pr-4 font-medium">Lost</th>
            <th className="py-2 pr-4 font-medium">Win rate</th>
            <th className="py-2 font-medium">Active pipeline</th>
          </tr>
        </thead>
        <tbody>
          {reps.map((rep) => {
            const winRate = rep.wonCount + rep.lostCount > 0 ? (rep.wonCount / (rep.wonCount + rep.lostCount)) * 100 : 0;
            return (
              <tr key={rep.userId} className="border-b border-neutral-100 last:border-0 dark:border-neutral-900">
                <td className="py-2.5 pr-4 font-medium text-neutral-900 dark:text-white">{rep.name}</td>
                <td className="py-2.5 pr-4 text-neutral-700 dark:text-neutral-300">{formatNumber(rep.wonCount)}</td>
                <td className="py-2.5 pr-4 text-neutral-700 dark:text-neutral-300">{formatCurrency(rep.wonCents)}</td>
                <td className="py-2.5 pr-4 text-neutral-700 dark:text-neutral-300">{formatNumber(rep.lostCount)}</td>
                <td className="py-2.5 pr-4 text-neutral-700 dark:text-neutral-300">{formatPercent(winRate)}</td>
                <td className="py-2.5 text-neutral-700 dark:text-neutral-300">{formatNumber(rep.activeCount)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
