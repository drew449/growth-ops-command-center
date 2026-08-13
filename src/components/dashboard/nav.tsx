"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  LayoutDashboard,
  DollarSign,
  Users,
  Filter,
  Megaphone,
  Trophy,
  LogOut,
  GitBranch,
  Plug,
} from "lucide-react";

const ALL_ITEMS = [
  { href: "/dashboard", label: "Command center", icon: LayoutDashboard, key: "overview" },
  { href: "/dashboard/full-funnel", label: "Full funnel", icon: GitBranch, key: "full-funnel" },
  { href: "/dashboard/revenue", label: "Revenue", icon: DollarSign, key: "revenue" },
  { href: "/dashboard/leads", label: "Leads", icon: Users, key: "leads" },
  { href: "/dashboard/conversion", label: "Conversion", icon: Filter, key: "conversion" },
  { href: "/dashboard/campaigns", label: "Campaigns", icon: Megaphone, key: "campaigns" },
  { href: "/dashboard/reps", label: "Rep performance", icon: Trophy, key: "reps" },
  { href: "/dashboard/connections", label: "Connections", icon: Plug, key: "connections" },
] as const;

export function DashboardNav({
  canViewReps,
  roleLabel,
  userName,
}: {
  canViewReps: boolean;
  roleLabel: string;
  userName: string;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const items = ALL_ITEMS.filter((i) => (i.key === "reps" || i.key === "connections" ? canViewReps : true));

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  return (
    <nav className="flex h-full flex-col justify-between p-4">
      <div>
        <div className="mb-6 px-2">
          <p className="text-sm font-semibold text-neutral-900 dark:text-white">Growth Ops</p>
          <p className="text-xs text-neutral-500">{userName} · {roleLabel}</p>
        </div>
        <ul className="space-y-1">
          {items.map((item) => {
            const active = pathname === item.href;
            const Icon = item.icon;
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className={cn(
                    "flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                    active
                      ? "bg-neutral-900 text-white dark:bg-white dark:text-neutral-900"
                      : "text-neutral-600 hover:bg-neutral-100 dark:text-neutral-300 dark:hover:bg-neutral-900"
                  )}
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
      <Button variant="ghost" className="justify-start" onClick={handleLogout}>
        <LogOut className="h-4 w-4" />
        Switch view
      </Button>
    </nav>
  );
}
