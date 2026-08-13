export type Role = "admin" | "internal" | "client";

export const ROLES: { value: Role; label: string; description: string }[] = [
  {
    value: "admin",
    label: "Agency Admin",
    description: "Full visibility: revenue, funnel, rep-level performance, campaigns.",
  },
  {
    value: "internal",
    label: "Agency Team",
    description: "Same as admin, minus sensitive rep compensation-style detail.",
  },
  {
    value: "client",
    label: "Client",
    description: "Revenue, leads, and conversion metrics — no internal rep attribution.",
  },
];

export function isRole(value: string | undefined): value is Role {
  return value === "admin" || value === "internal" || value === "client";
}

export interface Permissions {
  canViewReps: boolean;
  canViewCampaigns: boolean;
  roleLabel: string;
}

export function permissionsForRole(role: Role): Permissions {
  switch (role) {
    case "admin":
      return { canViewReps: true, canViewCampaigns: true, roleLabel: "Agency Admin" };
    case "internal":
      return { canViewReps: true, canViewCampaigns: true, roleLabel: "Agency Team" };
    case "client":
      return { canViewReps: false, canViewCampaigns: true, roleLabel: "Client" };
  }
}
