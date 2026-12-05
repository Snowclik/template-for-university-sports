export interface AdminCollaborator {
  email: string;
  name: string;
  role: string;
  permissions: string[];
  createdAt: string;
}

interface ClerkEmailAddressLike {
  emailAddress?: string | null;
  verification?: { status?: string | null } | null;
}

export interface ClerkUserLike {
  id?: string;
  fullName?: string | null;
  username?: string | null;
  primaryEmailAddress?: { emailAddress?: string | null } | null;
  emailAddresses?: ClerkEmailAddressLike[] | null;
}

export const SUPER_ADMIN_EMAIL = (
  import.meta.env.PUBLIC_ADMIN_EMAIL || ""
)
  .toLowerCase()
  .trim();

function collectUserEmails(user: ClerkUserLike | null | undefined): string[] {
  if (!user) return [];
  const emails = new Set<string>();
  const primary = user.primaryEmailAddress?.emailAddress?.toLowerCase().trim();
  if (primary) emails.add(primary);
  for (const e of user.emailAddresses || []) {
    if (e.verification?.status === "verified" && e.emailAddress) {
      emails.add(e.emailAddress.toLowerCase().trim());
    }
  }
  return Array.from(emails);
}

export function isSuperAdmin(user: ClerkUserLike | null | undefined): boolean {
  if (!user || !SUPER_ADMIN_EMAIL) return false;
  return collectUserEmails(user).includes(SUPER_ADMIN_EMAIL);
}

export function getUserPermissions(
  user: ClerkUserLike | null | undefined,
  collaborators: AdminCollaborator[] = [],
): string[] {
  if (!user) return [];
  if (isSuperAdmin(user)) return ["*"];

  const userEmails = collectUserEmails(user);
  const match = collaborators.find((c) => userEmails.includes(c.email.toLowerCase().trim()));
  if (match && Array.isArray(match.permissions)) {
    return match.permissions.filter((p) => p !== "accesos");
  }
  return [];
}

export function canUserAccessDashboard(
  user: ClerkUserLike | null | undefined,
  collaborators: AdminCollaborator[] = [],
): boolean {
  if (!user) return false;
  if (isSuperAdmin(user)) return true;
  return getUserPermissions(user, collaborators).length > 0;
}

export function hasAreaAccess(
  user: ClerkUserLike | null | undefined,
  areaId: string,
  collaborators: AdminCollaborator[] = [],
): boolean {
  if (!user) return false;
  if (isSuperAdmin(user)) return true;
  if (areaId === "accesos") return false;
  const perms = getUserPermissions(user, collaborators);
  return perms.includes("*") || perms.includes(areaId);
}
