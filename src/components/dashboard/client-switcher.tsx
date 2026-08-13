"use client";

import { useRouter } from "next/navigation";
import type { ClientConfig } from "@/lib/data/clients";

export function ClientSwitcher({ clients, selectedId }: { clients: ClientConfig[]; selectedId: string }) {
  const router = useRouter();

  async function handleChange(e: React.ChangeEvent<HTMLSelectElement>) {
    await fetch("/api/client-selection", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ clientId: e.target.value }),
    });
    router.refresh();
  }

  return (
    <select
      value={selectedId}
      onChange={handleChange}
      className="rounded-lg border border-neutral-300 bg-white px-2.5 py-1.5 text-xs font-medium text-neutral-700 outline-none dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-300"
    >
      {clients.map((c) => (
        <option key={c.id} value={c.id}>
          {c.name}
          {c.isDemo ? " (demo)" : ""}
        </option>
      ))}
    </select>
  );
}
